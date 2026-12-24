// Public reads that other agent websites can call through AgentPass's bridge.
// This module runs in a hidden frame on AgentPass's origin, not on the caller's page.
// It shares only public catalog and policy facts: no shortlist, holds, names or audit.

import { LibraryData } from "../library-data.js";

/**
 * Registers the public bridge read.
 */
class BridgeActions {
  /**
   * Every site may read these public facts. They are the same facts the page shows.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read.
   *
   * @param {object} actions The runtime registry facade.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  /**
   * Describe the public read.
   *
   * @returns {object} The action definition.
   */
  static readStateAction() {
    return {
      name: "get_library_state",
      description: "Read the public shelf, pickup days, opening hours, location and policies. This bridge returns public data only: no shortlist, holds, names or audit trail. Call it before answering about public availability, deposits, pickup days or policies.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Return the public state.
   *
   * @returns {object} Public catalog and policy facts.
   */
  static readState() {
    return LibraryData.publicState(new Date());
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
