// Boots the browser agent inside the AgentPass Tool Library page.
// Load it with <script type="module" src="site.js"></script>. The page needs the mount
// markup from agentify-website's assistant-section template.
//
// The site's own confirmation dialog is used for holds and cancellations. Anything else
// (there are no partner sites in this demo) falls back to the runtime's dialog.

import { App } from "./script.js";

/**
 * Boots the runtime in the page's assistant section and swaps in the site's own
 * confirmation dialog for the two irreversible actions.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key.
   */
  static GREETING = "I can read the shelf, shortlist tools, and ask for a hold or cancellation. Holds and cancellations always wait for your approval.";

  /**
   * The confirmation dialog's words for each irreversible action.
   */
  static DIALOGS = {
    place_hold: {
      title: "Place this hold?",
      sentence: "The library will hold this tool for the pickup day below. This is a demo: no deposit is charged, and no tool is reserved outside this tab.",
      confirm: "Place the hold",
      decline: "Don't hold it",
    },
    cancel_hold: {
      title: "Cancel this hold?",
      sentence: "This will release the hold and return the tool to the shelf. The audit trail will keep a record of the cancellation.",
      confirm: "Cancel this hold",
      decline: "Keep the hold",
    },
  };

  /**
   * Boot the runtime and report the result in the status line.
   *
   * @returns {Promise<object|null>} The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to this page.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. You can still use the page directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer.
   *
   * @param {object} engine The runtime engine.
   * @returns {boolean} True when a key is needed.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * Replace the runtime's general first chat message with the site's greeting.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions in
   * DIALOGS gets the site's dialog; anything else uses the runtime's dialog.
   *
   * @param {Array} items The actions waiting for confirmation.
   * @returns {Promise<boolean>} True when the visitor confirms.
   * @throws {Error} The site's refusal, when no dialog should open.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Use the runtime's consent card for any partner call. This demo calls no partners,
   * but the runtime still gets a well-behaved handler.
   *
   * @param {object} info What the card would show.
   * @returns {Promise<string>} The visitor's answer.
   */
  static async consent(info) {
    const answer = await AssistantMount.defaultConsent(info);
    AssistantMount.keepFocusInChat();
    return answer;
  }

  /**
   * Work out what the dialog says for one action: its words, readable details, the exact
   * call, and the site's refusal if the state would refuse it.
   *
   * @param {object} item The action waiting for confirmation.
   * @returns {object} The dialog content.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action from the page's own read-only
   * checks, so no rule is copied into this file.
   *
   * @param {string} action The action name.
   * @param {object} args The action's arguments.
   * @returns {object} Details by label, {refusal: reason}, or {}.
   */
  static reviewDetails(action, args) {
    if (action === "place_hold") {
      const check = App.page.checkHold(args);
      if (!check.ok) {
        return { refusal: check.reason };
      }
      return {
        Tool: check.tool.name,
        Pickup: `${check.pickupDayLabel}, ${check.pickupWindow}`,
        Name: check.visitorName,
        "Deposit at pickup": `${check.deposit} (not charged now)`,
        Mode: "Simulated demo hold",
      };
    }
    if (action === "cancel_hold") {
      const check = App.page.checkCancel(args);
      if (!check.ok) {
        return { refusal: check.reason };
      }
      return {
        Tool: check.hold.toolName,
        "Hold ID": check.hold.holdId,
        Pickup: `${check.hold.pickupDayLabel}, ${check.hold.pickupWindow}`,
        Effect: "Releases the tool back to the shelf",
      };
    }
    return {};
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, readable details, the
   * exact call under "Technical details", and two buttons.
   *
   * @param {object} content What the dialog says.
   * @param {Function} resolve Receives true when the visitor confirms.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);

    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);

    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }

    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * @param {object} dialog The dialog that just closed.
   * @param {Function} resolve Receives true when the visitor pressed confirm.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Put focus back in the chat input when a dialog left it on the page body.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
