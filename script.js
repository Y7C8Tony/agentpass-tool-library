// AgentPass Tool Library page.
// The page's buttons, the manual dialogs, the browser agent actions and the other-site
// bridge share the rules in this file and in library-data.js.

import { LibraryData } from "./library-data.js";

/**
 * Runs the library page and keeps the demo state in tab memory.
 *
 * One instance, App.page, exists per page. Operations validate their whole input first,
 * refuse by returning {ok: false, reason, field} and change nothing, and leave focus
 * moves and dialog resets to the page's own handlers.
 */
export class App {
  /**
   * The page object shared by the page, site-actions.js and site.js.
   */
  static page = null;

  /**
   * A fixed clock for tests, as a date-time string such as "2026-12-24T12:00:00", or
   * null for the real clock.
   */
  static fixedNow = null;

  /**
   * Human-readable labels for audit rows.
   */
  static AUDIT_LABELS = {
    update_shortlist: "Shortlist updated",
    place_hold: "Hold placed",
    cancel_hold: "Hold cancelled",
  };

  /**
   * Connect the page's elements and render the initial state.
   */
  constructor() {
    this.shortlistIds = new Set();
    this.holds = [];
    this.audit = [];
    this.version = 0;
    this.auditCounter = 0;
    this.pendingHoldToolId = null;
    this.pendingCancelHoldId = null;
    this.toolButtons = new Map();

    this.toolGrid = document.querySelector("#tool-grid");
    this.shortlistList = document.querySelector("#shortlist-list");
    this.shortlistEmpty = document.querySelector("#shortlist-empty");
    this.shortlistCount = document.querySelector("#shortlist-count");
    this.holdsList = document.querySelector("#holds-list");
    this.holdsEmpty = document.querySelector("#holds-empty");
    this.holdsCount = document.querySelector("#holds-count");
    this.auditList = document.querySelector("#audit-list");
    this.auditEmpty = document.querySelector("#audit-empty");
    this.pageStatus = document.querySelector("#page-status");
    this.trustActions = document.querySelector("#trust-actions");
    this.trustOtherAgents = document.querySelector("#trust-other-agents");
    this.trustModel = document.querySelector("#trust-model");
    this.trustSite = document.querySelector("#trust-site");
    this.manifestNetwork = document.querySelector("#manifest-network");
    this.manifestAgent = document.querySelector("#manifest-agent");
    this.holdsHeading = document.querySelector("#holds-heading");

    this.holdDialog = document.querySelector("#hold-dialog");
    this.holdForm = document.querySelector("#hold-form");
    this.holdToolName = document.querySelector("#hold-tool-name");
    this.holdToolMeta = document.querySelector("#hold-tool-meta");
    this.holdDay = document.querySelector("#hold-day");
    this.holdName = document.querySelector("#hold-name");
    this.holdError = document.querySelector("#hold-error");
    this.holdCancel = document.querySelector("#hold-cancel");

    this.cancelDialog = document.querySelector("#cancel-dialog");
    this.cancelForm = document.querySelector("#cancel-form");
    this.cancelToolName = document.querySelector("#cancel-tool-name");
    this.cancelMeta = document.querySelector("#cancel-meta");
    this.cancelError = document.querySelector("#cancel-error");
    this.cancelClose = document.querySelector("#cancel-close");
  }

  /**
   * Return the current time, or the fixed test clock when one is set.
   *
   * @returns {Date} The current time.
   */
  static now() {
    return App.fixedNow === null ? new Date() : new Date(App.fixedNow);
  }

  /**
   * Create an element with optional text and class.
   *
   * @param {string} tag The tag name.
   * @param {string} [text] The text, if any.
   * @param {string} [className] The class, if any.
   * @returns {HTMLElement} The new element.
   */
  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) {
      node.textContent = text;
    }
    if (className) {
      node.className = className;
    }
    return node;
  }

  /**
   * Create a button with a type, class, accessible label and click handler.
   *
   * @param {string} text The visible text.
   * @param {string} className The class.
   * @param {string} label The aria-label.
   * @param {Function} handler The click handler.
   * @returns {HTMLButtonElement} The new button.
   */
  static button(text, className, label, handler) {
    const button = App.element("button", text, className);
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.addEventListener("click", handler);
    return button;
  }

  /**
   * Build a refusal that changes nothing.
   *
   * @param {string} reason The visitor-facing reason.
   * @param {string} field The input the reason is about.
   * @returns {{ok: false, reason: string, field: string}} The refusal.
   */
  static refusal(reason, field) {
    return {
      ok: false,
      reason: reason,
      field: field,
    };
  }

  /**
   * Trim a visitor-supplied string.
   *
   * @param {*} value The value to trim.
   * @returns {string} The trimmed string.
   */
  static text(value) {
    return String(value === undefined || value === null ? "" : value).trim();
  }

  /**
   * Connect the manual dialogs and render the page.
   */
  start() {
    this.holdForm.addEventListener("submit", this.onHoldSubmit.bind(this));
    this.holdCancel.addEventListener("click", () => this.holdDialog.close());
    this.cancelForm.addEventListener("submit", this.onCancelSubmit.bind(this));
    this.cancelClose.addEventListener("click", () => this.cancelDialog.close());
    this.renderAll();
  }

  /**
   * Describe the two bookable days from the current clock.
   *
   * @returns {{today: object, tomorrow: object}} The day map.
   */
  days() {
    return LibraryData.dayInfo(App.now());
  }

  /**
   * Render every part of the page that can change.
   */
  renderAll() {
    this.renderTools();
    this.renderShortlist();
    this.renderHolds();
    this.renderTrust();
    this.renderAudit();
  }

  /**
   * Tell the page's status line what happened. The agent's calls may also use it.
   *
   * @param {string} message The status text.
   */
  setStatus(message) {
    this.pageStatus.textContent = message;
    this.pageStatus.hidden = !message;
  }

  /**
   * Append an event to the tab's audit trail.
   *
   * @param {string} action The action name.
   * @param {string} detail A short description.
   * @param {string} source "you" or "assistant".
   */
  log(action, detail, source) {
    this.auditCounter += 1;
    this.audit.push({
      id: `EV-${this.auditCounter}`,
      at: App.now().toISOString(),
      action: action,
      detail: detail,
      source: source === "assistant" ? "assistant" : "you",
    });
    if (this.audit.length > 30) {
      this.audit.shift();
    }
  }

  /**
   * Read the current state for the assistant and the page. Personal records are copies
   * of this tab's shortlist and holds only; no other visitor's records exist here.
   *
   * @returns {object} The page state as plain JSON.
   */
  getState() {
    const now = App.now();
    const days = this.days();
    const time = new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);
    const views = LibraryData.toolViews(days, this.holds);
    const shortlist = [];
    for (const id of this.shortlistIds) {
      const tool = views.find((entry) => entry.id === id);
      if (tool) {
        shortlist.push({
          id: tool.id,
          name: tool.name,
          status: tool.status,
          statusLabel: tool.statusLabel,
        });
      }
    }
    return {
      today: {
        date: days.today.date,
        label: days.today.label,
        time: time,
      },
      days: days,
      tools: views,
      pageFacts: LibraryData.PUBLIC_FACTS,
      trust: {
        otherAgents: LibraryData.TRUST.otherAgents,
        model: LibraryData.TRUST.model,
        site: LibraryData.TRUST.site,
      },
      shortlist: shortlist,
      shortlistIds: [...this.shortlistIds],
      holds: this.holds.map((hold) => ({ ...hold })),
      audit: this.audit.slice(-5).map((event) => ({ ...event })),
      version: this.version,
    };
  }

  /**
   * Describe the current shortlist with display names.
   *
   * @returns {Array} Shortlist entries.
   */
  shortlistView() {
    const days = this.days();
    const views = LibraryData.toolViews(days, this.holds);
    const list = [];
    for (const id of this.shortlistIds) {
      const tool = views.find((entry) => entry.id === id);
      if (tool) {
        list.push({
          id: tool.id,
          name: tool.name,
          status: tool.status,
          statusLabel: tool.statusLabel,
        });
      }
    }
    return list;
  }

  /**
   * Add or remove one tool on the shortlist. Reversible and does not ask for approval.
   *
   * @param {string} id The tool id.
   * @param {boolean} include True to add, false to remove.
   * @param {string} [source] "you" from the page, "assistant" from the agent.
   * @returns {object} {ok: true, changed, shortlist, version, message} or a refusal.
   */
  updateShortlist(id, include, source = "you") {
    const tool = LibraryData.findTool(id);
    if (tool === null) {
      return App.refusal(`The shelf has no tool with the id "${id}".`, "id");
    }
    if (typeof include !== "boolean") {
      return App.refusal("Say whether to add or remove the tool.", "include");
    }
    const already = this.shortlistIds.has(id);
    if (already === include) {
      return {
        ok: true,
        changed: false,
        shortlist: this.shortlistView(),
        version: this.version,
        message: include
          ? `${tool.name} is already on the shortlist.`
          : `${tool.name} is not on the shortlist.`,
      };
    }
    if (include) {
      this.shortlistIds.add(id);
    } else {
      this.shortlistIds.delete(id);
    }
    this.version += 1;
    this.log(
      "update_shortlist",
      include ? `Added ${tool.name}` : `Removed ${tool.name}`,
      source,
    );
    this.renderTools();
    this.renderShortlist();
    this.renderAudit();
    const message = include
      ? `${tool.name} added to your shortlist.`
      : `${tool.name} removed from your shortlist.`;
    this.setStatus(message);
    return {
      ok: true,
      changed: true,
      shortlist: this.shortlistView(),
      version: this.version,
      message: message,
    };
  }

  /**
   * Check a hold without changing anything. The confirmation dialog and the operation
   * both call this, so they follow one set of rules.
   *
   * @param {object} details toolId, pickupDay, visitorName, expectedVersion.
   * @returns {object} A refusal, or {ok: true, ...details}.
   */
  checkHold(details) {
    if (!Number.isInteger(details.expectedVersion) || details.expectedVersion !== this.version) {
      return App.refusal(
        "The page has changed since it was read. Read it again and check with the visitor before holding.",
        "expectedVersion",
      );
    }
    const tool = LibraryData.findTool(details.toolId);
    if (tool === null) {
      return App.refusal(`The shelf has no tool with the id "${details.toolId}".`, "toolId");
    }
    const visitorName = App.text(details.visitorName);
    if (!visitorName) {
      return App.refusal("Please enter the name for the hold.", "visitorName");
    }
    if (visitorName.length > LibraryData.MAX_NAME_LENGTH) {
      return App.refusal(
        `Keep the name to ${LibraryData.MAX_NAME_LENGTH} characters or fewer.`,
        "visitorName",
      );
    }
    const active = LibraryData.activeHoldFor(this.holds, tool.id);
    if (active) {
      return App.refusal(
        `${tool.name} already has a hold in this tab. Cancel it first to change it.`,
        "toolId",
      );
    }
    if (tool.baseStatus !== "available") {
      const reason = tool.baseStatus === "on_loan"
        ? `${tool.name} is on loan and cannot be held right now.`
        : `${tool.name} is in repair and cannot be held right now.`;
      return App.refusal(reason, "toolId");
    }
    if (this.holds.length >= LibraryData.MAX_ACTIVE_HOLDS) {
      return App.refusal(
        `You already have ${LibraryData.MAX_ACTIVE_HOLDS} active holds. Cancel one before adding another.`,
        "holds",
      );
    }
    if (details.pickupDay !== "today" && details.pickupDay !== "tomorrow") {
      return App.refusal("Choose today or tomorrow for pickup.", "pickupDay");
    }
    if (!tool.availableDays.includes(details.pickupDay)) {
      const days = this.days();
      const allowed = tool.availableDays
        .map((key) => `${days[key].label}, ${days[key].window}`)
        .join(" or ");
      return App.refusal(
        `${tool.name} is not available for that pickup day. Available: ${allowed}.`,
        "pickupDay",
      );
    }
    const days = this.days();
    const day = days[details.pickupDay];
    return {
      ok: true,
      tool: tool,
      visitorName: visitorName,
      pickupDay: details.pickupDay,
      pickupDayLabel: day.label,
      pickupDate: day.date,
      pickupWindow: day.window,
      depositCents: tool.depositCents,
      deposit: LibraryData.money(tool.depositCents),
    };
  }

  /**
   * Build a unique, readable hold id for this tab.
   *
   * @param {Date} now The current time.
   * @returns {string} The hold id.
   */
  nextHoldId(now) {
    const base = `HOLD-${String(now.getTime()).slice(-6)}`;
    let candidate = base;
    let suffix = 2;
    while (this.holds.some((hold) => hold.holdId === candidate)) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
    return candidate;
  }

  /**
   * Place a hold after checkHold() passes. This changes state and renders; it never
   * opens a dialog or moves focus, so the agent can call it while the visitor types.
   *
   * @param {object} details toolId, pickupDay, visitorName, expectedVersion.
   * @param {string} [source] "you" from the page, "assistant" from the agent.
   * @returns {object} {ok: true, hold, holds, version, message} or a refusal.
   */
  placeHold(details, source = "you") {
    const check = this.checkHold(details);
    if (!check.ok) {
      return check;
    }
    const now = App.now();
    const hold = {
      holdId: this.nextHoldId(now),
      toolId: check.tool.id,
      toolName: check.tool.name,
      visitorName: check.visitorName,
      pickupDay: check.pickupDay,
      pickupDayLabel: check.pickupDayLabel,
      pickupDate: check.pickupDate,
      pickupWindow: check.pickupWindow,
      deposit: check.deposit,
      depositCents: check.depositCents,
      status: "active",
      createdAt: now.toISOString(),
    };
    this.holds.push(hold);
    this.version += 1;
    this.log(
      "place_hold",
      `${hold.toolName} for ${hold.pickupDayLabel}`,
      source,
    );
    this.renderAll();
    const message = `Hold ${hold.holdId} placed for ${hold.toolName} on ${hold.pickupDayLabel}.`;
    this.setStatus(message);
    return {
      ok: true,
      hold: { ...hold },
      holds: this.holds.map((entry) => ({ ...entry })),
      version: this.version,
      message: message,
    };
  }

  /**
   * Check a cancellation without changing anything.
   *
   * @param {object} details holdId and expectedVersion.
   * @returns {object} A refusal, or {ok: true, hold}.
   */
  checkCancel(details) {
    if (!Number.isInteger(details.expectedVersion) || details.expectedVersion !== this.version) {
      return App.refusal(
        "The page has changed since it was read. Read it again before cancelling a hold.",
        "expectedVersion",
      );
    }
    const hold = this.holds.find(
      (entry) => entry.holdId === details.holdId && entry.status === "active",
    );
    if (!hold) {
      return App.refusal("No active hold has that id.", "holdId");
    }
    return {
      ok: true,
      hold: hold,
    };
  }

  /**
   * Cancel a hold after checkCancel() passes.
   *
   * @param {object} details holdId and expectedVersion.
   * @param {string} [source] "you" from the page, "assistant" from the agent.
   * @returns {object} {ok: true, cancelled, holds, version, message} or a refusal.
   */
  cancelHold(details, source = "you") {
    const check = this.checkCancel(details);
    if (!check.ok) {
      return check;
    }
    const cancelled = { ...check.hold };
    this.holds = this.holds.filter((entry) => entry.holdId !== cancelled.holdId);
    this.version += 1;
    this.log(
      "cancel_hold",
      `${cancelled.toolName} (${cancelled.holdId})`,
      source,
    );
    this.renderAll();
    const message = `Hold ${cancelled.holdId} cancelled. ${cancelled.toolName} is back on the shelf.`;
    this.setStatus(message);
    return {
      ok: true,
      cancelled: cancelled,
      holds: this.holds.map((entry) => ({ ...entry })),
      version: this.version,
      message: message,
    };
  }

  /**
   * Render every tool card.
   */
  renderTools() {
    const days = this.days();
    const views = LibraryData.toolViews(days, this.holds);
    this.toolGrid.replaceChildren();
    this.toolButtons = new Map();

    for (const view of views) {
      const card = App.element("article", undefined, "tool-card");
      card.dataset.toolId = view.id;
      if (view.status === "held") {
        card.className += " is-held";
      }
      if (view.status === "on_loan" || view.status === "repair") {
        card.className += " is-unavailable";
      }

      const top = App.element("div", undefined, "tool-card-top");
      const icon = App.element("span", undefined, `tool-icon icon-${view.icon}`);
      icon.setAttribute("aria-hidden", "true");
      const badge = App.element(
        "span",
        view.statusLabel,
        `status-badge status-${view.status}`,
      );
      top.append(icon, badge);

      const heading = App.element("h3", view.name);
      heading.id = `tool-${view.id}-heading`;
      card.setAttribute("aria-labelledby", heading.id);
      const category = App.element("p", view.category, "tool-category");
      const note = App.element("p", view.note, "tool-note");

      const facts = App.element("dl", undefined, "tool-facts");
      const rows = [
        ["Deposit at pickup", view.deposit],
        ["Condition", view.condition],
        ["Pickup", view.pickupNote],
      ];
      for (const [label, value] of rows) {
        const row = App.element("div", undefined, "tool-fact");
        row.append(
          App.element("dt", label),
          App.element("dd", value),
        );
        facts.append(row);
      }

      const actions = App.element("div", undefined, "tool-actions");
      const shortlisted = this.shortlistIds.has(view.id);
      const shortlistButton = App.button(
        shortlisted ? "Shortlisted" : "Shortlist",
        "button button-quiet shortlist-button",
        shortlisted
          ? `Remove ${view.name} from shortlist`
          : `Add ${view.name} to shortlist`,
        () => this.toggleShortlistFromButton(view.id),
      );
      shortlistButton.setAttribute("aria-pressed", String(shortlisted));

      let holdButton;
      if (view.status === "held") {
        holdButton = App.button(
          "Held",
          "button button-primary hold-button",
          `${view.name} is already held`,
          () => {},
        );
        holdButton.disabled = true;
      } else if (view.status === "available") {
        holdButton = App.button(
          "Reserve",
          "button button-primary hold-button",
          `Reserve ${view.name}`,
          () => this.openHoldDialog(view.id),
        );
      } else {
        holdButton = App.button(
          "Unavailable",
          "button button-primary hold-button",
          `${view.name} is unavailable`,
          () => {},
        );
        holdButton.disabled = true;
      }

      actions.append(shortlistButton, holdButton);
      card.append(top, category, heading, note, facts, actions);
      this.toolGrid.append(card);
      this.toolButtons.set(view.id, {
        shortlist: shortlistButton,
        hold: holdButton,
      });
    }
  }

  /**
   * Render the shortlist side panel.
   */
  renderShortlist() {
    this.shortlistList.replaceChildren();
    const days = this.days();
    const views = LibraryData.toolViews(days, this.holds);
    this.shortlistCount.textContent = `${this.shortlistIds.size} saved`;
    this.shortlistEmpty.hidden = this.shortlistIds.size > 0;

    for (const id of this.shortlistIds) {
      const view = views.find((entry) => entry.id === id);
      if (!view) {
        continue;
      }
      const row = App.element("li", undefined, "mini-row");
      const copy = App.element("div", undefined, "mini-copy");
      copy.append(
        App.element("span", view.name, "mini-name"),
        App.element("span", `${view.statusLabel} · ${view.deposit} deposit`, "mini-meta"),
      );
      const remove = App.button("×", "icon-button", `Remove ${view.name} from shortlist`, () => {
        this.updateShortlist(id, false, "you");
        this.focusShortlistButton(id);
      });
      row.append(copy, remove);
      this.shortlistList.append(row);
    }
  }

  /**
   * Render the active holds side panel.
   */
  renderHolds() {
    this.holdsList.replaceChildren();
    this.holdsCount.textContent = `${this.holds.length} active`;
    this.holdsEmpty.hidden = this.holds.length > 0;

    for (const hold of this.holds) {
      const row = App.element("li", undefined, "hold-row");
      const heading = App.element("div", undefined, "hold-heading");
      heading.append(
        App.element("strong", hold.toolName),
        App.element("span", hold.holdId, "hold-id"),
      );
      const meta = App.element("p", undefined, "hold-meta");
      meta.textContent = `${hold.pickupDayLabel}, ${hold.pickupWindow} · ${hold.visitorName}`;
      const cancel = App.button(
        "Cancel",
        "button button-quiet button-small",
        `Cancel hold ${hold.holdId} for ${hold.toolName}`,
        () => this.openCancelDialog(hold.holdId),
      );
      row.append(heading, meta, cancel);
      this.holdsList.append(row);
    }
  }

  /**
   * Render the public trust card and its manifest facts.
   */
  renderTrust() {
    this.trustOtherAgents.textContent = LibraryData.TRUST.otherAgents;
    this.trustModel.textContent = LibraryData.TRUST.model;
    this.trustSite.textContent = LibraryData.TRUST.site;
    this.manifestNetwork.textContent = LibraryData.NETWORK;
    this.manifestAgent.textContent = LibraryData.FRONT_AGENT;
    this.trustActions.replaceChildren();

    for (const action of LibraryData.ACTION_CARDS) {
      const row = App.element("tr");
      const name = App.element("td");
      name.append(
        App.element("strong", action.title),
        App.element("code", action.name, "action-code"),
      );
      const effect = App.element("td");
      effect.append(
        App.element(
          "span",
          action.effect === "read" ? "Read" : action.effect === "write" ? "Write" : "Irreversible",
          `effect effect-${action.effect}`,
        ),
      );
      const approval = App.element(
        "td",
        action.approval ? "You approve" : "No",
        action.approval ? "approval-needed" : "approval-none",
      );
      const summary = App.element("td");
      summary.append(
        App.element("span", action.summary),
        App.element("span", `Data: ${action.data}`, "trust-data"),
      );
      row.append(name, effect, approval, summary);
      this.trustActions.append(row);
    }
  }

  /**
   * Render the last events in the audit trail.
   */
  renderAudit() {
    this.auditList.replaceChildren();
    const recent = this.audit.slice(-8);
    this.auditEmpty.hidden = recent.length > 0;

    for (const event of recent) {
      const row = App.element("li", undefined, "audit-row");
      const time = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(new Date(event.at));
      const top = App.element("div", undefined, "audit-top");
      top.append(
        App.element("span", time, "audit-time"),
        App.element("span", event.source === "assistant" ? "Concierge" : "You", `audit-source source-${event.source}`),
      );
      const title = App.element("strong", App.AUDIT_LABELS[event.action] || event.action);
      const detail = App.element("p", event.detail, "audit-detail");
      row.append(top, title, detail);
      this.auditList.append(row);
    }
  }

  /**
   * Toggle a tool's shortlist state from a card button.
   *
   * @param {string} id The tool id.
   */
  toggleShortlistFromButton(id) {
    const include = !this.shortlistIds.has(id);
    const result = this.updateShortlist(id, include, "you");
    if (!result.ok) {
      this.setStatus(result.reason);
    }
    this.focusShortlistButton(id);
  }

  /**
   * Put keyboard focus back on the card's shortlist button after a rerender.
   *
   * @param {string} id The tool id.
   */
  focusShortlistButton(id) {
    const buttons = this.toolButtons.get(id);
    if (buttons && buttons.shortlist && typeof buttons.shortlist.focus === "function") {
      buttons.shortlist.focus();
    }
  }

  /**
   * Open the manual hold dialog for one tool.
   *
   * @param {string} id The tool id.
   */
  openHoldDialog(id) {
    const tool = LibraryData.findTool(id);
    if (tool === null) {
      this.setStatus("That tool is no longer on the shelf.");
      return;
    }
    const days = this.days();
    const view = LibraryData.toolView(tool, this.holds, days);
    if (view.status !== "available") {
      this.setStatus(`${tool.name} is not available to reserve.`);
      return;
    }
    this.pendingHoldToolId = id;
    this.holdToolName.textContent = tool.name;
    this.holdToolMeta.textContent =
      `Deposit ${view.deposit} at pickup (not charged now). ${view.note}`;
    this.holdDay.replaceChildren();
    for (const key of view.availableDays) {
      const option = App.element("option", `${days[key].label}, ${days[key].window}`);
      option.value = key;
      this.holdDay.append(option);
    }
    this.holdName.value = "";
    this.holdError.textContent = "";
    this.holdError.hidden = true;
    this.holdDialog.showModal();
    this.holdName.focus();
  }

  /**
   * Open the manual cancellation dialog for one hold.
   *
   * @param {string} holdId The hold id.
   */
  openCancelDialog(holdId) {
    const hold = this.holds.find((entry) => entry.holdId === holdId);
    if (!hold) {
      this.setStatus("That hold is no longer active.");
      return;
    }
    this.pendingCancelHoldId = holdId;
    this.cancelToolName.textContent = hold.toolName;
    this.cancelMeta.textContent =
      `${hold.pickupDayLabel}, ${hold.pickupWindow} · ${hold.visitorName} · ${hold.holdId}`;
    this.cancelError.textContent = "";
    this.cancelError.hidden = true;
    this.cancelDialog.showModal();
  }

  /**
   * Handle the manual hold form. The click is the visitor's confirmation; the operation
   * still checks the current state.
   *
   * @param {Event} event The submit event.
   */
  onHoldSubmit(event) {
    event.preventDefault();
    if (this.pendingHoldToolId === null) {
      return;
    }
    const result = this.placeHold({
      toolId: this.pendingHoldToolId,
      pickupDay: this.holdDay.value,
      visitorName: this.holdName.value,
      expectedVersion: this.version,
    }, "you");
    if (!result.ok) {
      this.holdError.textContent = result.reason;
      this.holdError.hidden = false;
      return;
    }
    this.pendingHoldToolId = null;
    this.holdForm.reset();
    this.holdDialog.close();
    if (this.holdsHeading && typeof this.holdsHeading.focus === "function") {
      this.holdsHeading.focus();
    }
  }

  /**
   * Handle the manual cancellation form.
   *
   * @param {Event} event The submit event.
   */
  onCancelSubmit(event) {
    event.preventDefault();
    if (this.pendingCancelHoldId === null) {
      return;
    }
    const result = this.cancelHold({
      holdId: this.pendingCancelHoldId,
      expectedVersion: this.version,
    }, "you");
    if (!result.ok) {
      this.cancelError.textContent = result.reason;
      this.cancelError.hidden = false;
      return;
    }
    this.pendingCancelHoldId = null;
    this.cancelForm.reset();
    this.cancelDialog.close();
    if (this.holdsHeading && typeof this.holdsHeading.focus === "function") {
      this.holdsHeading.focus();
    }
  }
}

// Start only on the library page. The bridge imports library-data.js directly, not this
// module, and the tests use the same page object the browser does.
if (typeof document !== "undefined" && document.querySelector("#tool-grid")) {
  App.page = new App();
  App.page.start();
}
