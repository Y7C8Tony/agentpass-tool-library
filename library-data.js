// Shared, DOM-free data for the AgentPass Tool Library.
// The page, the agent actions and the bridge that other agent sites call all read
// these facts. Keeping them here means the public catalog cannot drift between the
// page, the browser agent, and the bridge.

/**
 * The library's catalog, public policies and the metadata shown on the trust card.
 */
export class LibraryData {
  static NAME = "AgentPass Tool Library";
  static SHORT_NAME = "AgentPass";
  static NETWORK = "agentpass_library";
  static FRONT_AGENT = "agentpass_concierge";
  static ADDRESS = "14 Mill Lane, Riverside";
  static CONTACT = "hello@agentpass.example";
  static HOURS = "Wednesday–Sunday, 10 am–6 pm. Closed Monday and Tuesday.";
  static DEMO_NOTE = "Demo library: holds are simulated. No payment is taken, and no tool is handed over.";

  static PICKUP_WINDOWS = {
    today: "4–7 pm",
    tomorrow: "10 am–1 pm",
  };

  static MAX_ACTIVE_HOLDS = 2;
  static MAX_NAME_LENGTH = 60;

  /**
   * The tools on the shelf. `baseStatus` is availability before the visitor's own
   * holds: available, on loan, or in repair. `availableDays` uses the day keys from
   * dayInfo().
   */
  static TOOLS = [
    {
      id: "drill",
      name: "Cordless drill",
      category: "Repair",
      icon: "drill",
      depositCents: 2000,
      condition: "Good",
      note: "18V drill, two batteries, charger, and a 24-piece bit set.",
      baseStatus: "available",
      availableDays: ["today", "tomorrow"],
      statusNote: "At the front desk and ready to go.",
    },
    {
      id: "ladder",
      name: "6 ft step ladder",
      category: "Home",
      icon: "ladder",
      depositCents: 1500,
      condition: "Good",
      note: "Aluminum, 250 lb capacity, with a folding shelf.",
      baseStatus: "available",
      availableDays: ["today", "tomorrow"],
      statusNote: "At the front desk and ready to go.",
    },
    {
      id: "saw",
      name: "Circular saw",
      category: "Repair",
      icon: "saw",
      depositCents: 2000,
      condition: "Fair",
      note: "7-1/4 inch blade, corded, with a fresh blade and guard.",
      baseStatus: "available",
      availableDays: ["tomorrow"],
      statusNote: "Being checked today; ready tomorrow.",
    },
    {
      id: "tent",
      name: "Two-person tent",
      category: "Outdoors",
      icon: "tent",
      depositCents: 3000,
      condition: "Good",
      note: "Rain fly, stakes, and a stuff sack included.",
      baseStatus: "available",
      availableDays: ["today"],
      statusNote: "Ready today only.",
    },
    {
      id: "sewing",
      name: "Sewing machine",
      category: "Making",
      icon: "sewing",
      depositCents: 2500,
      condition: "Like new",
      note: "Mechanical machine with foot pedal and manual.",
      baseStatus: "on_loan",
      availableDays: [],
      statusNote: "On loan to another member; expected back Friday.",
    },
    {
      id: "camera",
      name: "Instant camera",
      category: "Creative",
      icon: "camera",
      depositCents: 3500,
      condition: "Good",
      note: "Film is not included.",
      baseStatus: "repair",
      availableDays: [],
      statusNote: "In repair while the shutter is checked.",
    },
  ];

  /**
   * The action ledger shown on the public trust card. It mirrors the four actions
   * registered in site-actions.js. No descriptions live in the HOCON instructions:
   * the card is page copy, not a model prompt.
   */
  static ACTION_CARDS = [
    {
      name: "get_library_state",
      title: "Read the shelf",
      effect: "read",
      approval: false,
      summary: "Reads the current tools, pickup days, policies, shortlist, holds, and audit trail.",
      data: "Tool data, your hold details, and your name on a hold.",
    },
    {
      name: "update_shortlist",
      title: "Edit the shortlist",
      effect: "write",
      approval: false,
      summary: "Adds or removes one tool on the shortlist. You can undo it on the page.",
      data: "Tool IDs only.",
    },
    {
      name: "place_hold",
      title: "Reserve a tool",
      effect: "irreversible",
      approval: true,
      summary: "Creates a simulated hold for one tool and one pickup day.",
      data: "Tool, pickup day, and the name you type.",
    },
    {
      name: "cancel_hold",
      title: "Cancel a hold",
      effect: "irreversible",
      approval: true,
      summary: "Releases one of your holds and returns the tool to the shelf.",
      data: "The hold ID and the current page version.",
    },
  ];

  static TRUST = {
    otherAgents:
      "Other agent sites can read the public catalog, pickup days, hours, location, and policies. They cannot see your shortlist, holds, name, or audit trail.",
    model:
      "The concierge and the hold steward are browser agents. They use the LLM provider and key you choose in AI model settings. The provider sees the messages and page data needed to answer.",
    site:
      "AgentPass is a static site. There is no AgentPass server, account, or database; this tab keeps the demo state in memory until you refresh.",
  };

  static PUBLIC_FACTS = {
    demo: "Demo library: holds are simulated. No payment is taken, and no tool is handed over.",
    hours: "Open Wednesday–Sunday, 10 am–6 pm. Closed Monday and Tuesday.",
    location: "14 Mill Lane, Riverside. Pickup is at the side door.",
    policies:
      "One active hold per tool, and up to two active holds per visitor. Pickup days are today or tomorrow; the library does not reserve a specific hour. Deposits are paid at pickup, not online.",
    otherAgents:
      "Other agent sites can read the public catalog, pickup days, hours, location, and policies. They cannot see your shortlist, holds, name, or audit trail.",
    contact: "Questions? Visit the front desk or email hello@agentpass.example. This is a demo address.",
    howTo:
      "Ask the concierge what is on the shelf, shortlist a tool, or request a hold. The concierge can propose a hold, but only you can approve it.",
  };

  /**
   * Format integer cents as a display string.
   *
   * @param {number} cents The amount in cents.
   * @returns {string} The amount in US dollars.
   */
  static money(cents) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(cents / 100);
  }

  /**
   * Build the two bookable days around a given clock.
   *
   * @param {Date} now The current time.
   * @returns {{today: object, tomorrow: object}} Day keys, ISO dates, labels and pickup windows.
   */
  static dayInfo(now) {
    const make = (date, key) => {
      const iso = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");
      const label = new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(date);
      return {
        key: key,
        date: iso,
        label: label,
        window: LibraryData.PICKUP_WINDOWS[key],
      };
    };
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return {
      today: make(today, "today"),
      tomorrow: make(tomorrow, "tomorrow"),
    };
  }

  /**
   * Find one tool by id.
   *
   * @param {string} id The tool id.
   * @returns {object|null} The tool, or null.
   */
  static findTool(id) {
    for (const tool of LibraryData.TOOLS) {
      if (tool.id === id) {
        return tool;
      }
    }
    return null;
  }

  /**
   * Find the active hold for a tool, if any.
   *
   * @param {Array} holds The current active holds.
   * @param {string} toolId The tool id.
   * @returns {object|null} The active hold, or null.
   */
  static activeHoldFor(holds, toolId) {
    for (const hold of holds) {
      if (hold.status === "active" && hold.toolId === toolId) {
        return hold;
      }
    }
    return null;
  }

  /**
   * Describe one tool for the visitor and the agent.
   *
   * @param {object} tool A raw catalog entry.
   * @param {Array} holds Active holds in this tab.
   * @param {object} days The two-day map from dayInfo().
   * @returns {object} A plain JSON view of the tool.
   */
  static toolView(tool, holds, days) {
    const active = LibraryData.activeHoldFor(holds, tool.id);
    let status = tool.baseStatus;
    let statusLabel = "On the shelf";
    let availableDays = [];
    let pickupNote = tool.statusNote;

    if (active) {
      status = "held";
      statusLabel = "Held for you";
      pickupNote = `Pickup ${active.pickupDayLabel}, ${active.pickupWindow}.`;
    } else if (tool.baseStatus === "available") {
      availableDays = tool.availableDays.slice();
      pickupNote = availableDays
        .map((key) => `${days[key].label}, ${days[key].window}`)
        .join(" or ");
    } else if (tool.baseStatus === "on_loan") {
      statusLabel = "On loan";
    } else if (tool.baseStatus === "repair") {
      statusLabel = "In repair";
    }

    return {
      id: tool.id,
      name: tool.name,
      category: tool.category,
      icon: tool.icon,
      condition: tool.condition,
      note: tool.note,
      deposit: LibraryData.money(tool.depositCents),
      depositCents: tool.depositCents,
      status: status,
      statusLabel: statusLabel,
      statusNote: tool.statusNote,
      pickupNote: pickupNote,
      availableDays: availableDays,
      availableDayLabels: availableDays.map((key) => `${days[key].label}, ${days[key].window}`),
      heldByYou: Boolean(active),
      holdId: active ? active.holdId : null,
    };
  }

  /**
   * List every tool as plain JSON.
   *
   * @param {object} days The two-day map from dayInfo().
   * @param {Array} holds Active holds in this tab.
   * @returns {Array} One tool view per catalog entry.
   */
  static toolViews(days, holds) {
    return LibraryData.TOOLS.map((tool) => LibraryData.toolView(tool, holds, days));
  }

  /**
   * The public state that any site may read. It never includes a visitor's
   * shortlist, holds, name or audit trail.
   *
   * @param {Date} now The current time.
   * @returns {object} The public catalog, days and policy facts.
   */
  static publicState(now) {
    const days = LibraryData.dayInfo(now);
    return {
      library: {
        name: LibraryData.NAME,
        address: LibraryData.ADDRESS,
        hours: LibraryData.HOURS,
        contact: LibraryData.CONTACT,
        demoNote: LibraryData.DEMO_NOTE,
      },
      today: {
        date: days.today.date,
        label: days.today.label,
        time: new Intl.DateTimeFormat("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(now),
      },
      days: days,
      tools: LibraryData.toolViews(days, []),
      facts: LibraryData.PUBLIC_FACTS,
      otherAgents: LibraryData.TRUST.otherAgents,
    };
  }
}
