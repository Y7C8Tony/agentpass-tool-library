// Registers the AgentPass Tool Library's operations with the browser agent.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, so the assistant, the page buttons and the
// manual dialogs share one set of rules. The runtime validates arguments against the
// inputSchema and asks the visitor to confirm "irreversible" actions first.

import { App } from "./script.js";
import { LibraryData } from "./library-data.js";

/**
 * Describes the library's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * @param {object} actions The runtime registry facade with register(definition).
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.updateShortlistAction());
    actions.register(SiteActions.placeHoldAction());
    actions.register(SiteActions.cancelHoldAction());
  }

  /**
   * Describe the read action that returns the current shelf, the visitor's shortlist
   * and holds, the trust facts and the tab's audit trail.
   *
   * @returns {object} The action definition.
   */
  static readStateAction() {
    return {
      name: "get_library_state",
      description: "Read the current shelf: tools, deposits, conditions, pickup days, policies, the visitor's shortlist, active holds, the page version, and the audit trail. Call it before answering about availability, deposits, pickup days, policies, the shortlist, holds, or what other agents can see. Call it again in each turn that needs the current state: the visitor can also use the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * @returns {object} The page state as plain JSON.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the reversible shortlist write.
   *
   * @returns {object} The action definition.
   */
  static updateShortlistAction() {
    return {
      name: "update_shortlist",
      description: "Call it only when the visitor asks to save or remove a tool on the shortlist. Adds or removes one tool, keeping the rest. Returns the updated shortlist and version, or ok false with a reason. This is reversible on the page and does not create a hold.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "include"],
        properties: {
          id: {
            type: "string",
            enum: LibraryData.TOOLS.map((tool) => tool.id),
            description: "Tool id from website_get_library_state.",
          },
          include: {
            type: "boolean",
            description: "True to add the tool to the shortlist; false to remove it.",
          },
        },
      },
      execute: SiteActions.updateShortlist,
    };
  }

  /**
   * Add or remove one tool on the shortlist.
   *
   * @param {object} args The validated arguments.
   * @returns {object} The updated state or a refusal.
   */
  static updateShortlist(args) {
    return App.page.updateShortlist(args.id, args.include, "assistant");
  }

  /**
   * Describe the irreversible hold action.
   *
   * @returns {object} The action definition.
   */
  static placeHoldAction() {
    return {
      name: "place_hold",
      description: "Reserve one available tool for the visitor. First ask for the visitor's name and whether they want today or tomorrow; check the tool's availableDays in website_get_library_state and handle a refusal. In the same turn, first call website_get_library_state and wait for its result: this needs the current version. The browser asks the visitor to confirm. The site refuses a stale expectedVersion, an unavailable tool, a day the tool is not offered, a second hold for the same tool, or a third active hold. No deposit is charged and no real pickup is arranged.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "pickupDay", "visitorName", "expectedVersion"],
        properties: {
          toolId: {
            type: "string",
            enum: LibraryData.TOOLS.map((tool) => tool.id),
            description: "Tool id from website_get_library_state.",
          },
          pickupDay: {
            type: "string",
            enum: ["today", "tomorrow"],
            description: "The pickup day the visitor chose. The tool must include this day in availableDays.",
          },
          visitorName: {
            type: "string",
            minLength: 1,
            maxLength: LibraryData.MAX_NAME_LENGTH,
            description: "The name the visitor gave for the hold.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest page version from website_get_library_state in this turn.",
          },
        },
      },
      execute: SiteActions.placeHold,
    };
  }

  /**
   * Place a hold through the page's own operation.
   *
   * @param {object} args The validated, visitor-confirmed arguments.
   * @returns {object} The hold receipt or a refusal.
   */
  static placeHold(args) {
    return App.page.placeHold(args, "assistant");
  }

  /**
   * Describe the irreversible cancellation action.
   *
   * @returns {object} The action definition.
   */
  static cancelHoldAction() {
    return {
      name: "cancel_hold",
      description: "Cancel one active hold for the visitor. First ask which hold if they have more than one. In the same turn, first call website_get_library_state and wait for its result: this needs a current holdId and version. The browser asks the visitor to confirm. The site refuses a stale expectedVersion or an unknown hold. This releases the tool back to the shelf.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["holdId", "expectedVersion"],
        properties: {
          holdId: {
            type: "string",
            minLength: 1,
            maxLength: 40,
            description: "The hold id from the visitor's active holds in website_get_library_state.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest page version from website_get_library_state in this turn.",
          },
        },
      },
      execute: SiteActions.cancelHold,
    };
  }

  /**
   * Cancel a hold through the page's own operation.
   *
   * @param {object} args The validated, visitor-confirmed arguments.
   * @returns {object} The cancellation receipt or a refusal.
   */
  static cancelHold(args) {
    return App.page.cancelHold(args, "assistant");
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
