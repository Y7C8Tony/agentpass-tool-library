// Local OpenAI-compatible mock model for browser tests only.
// It is not part of the published site and is never advertised in the manifest.
// Run: node dev/mock_llm.mjs

import http from "node:http";

const PORT = Number(process.env.MOCK_PORT || 8099);
const MODEL = "mock-model";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "X-Nsdeploy-LLM-Route",
};

function sendJson(res, status, value) {
  res.writeHead(status, {
    ...CORS,
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(value));
}

function parseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function toolResult(message) {
  if (!message) {
    return null;
  }
  const parsed = parseJson(message.content);
  if (parsed && typeof parsed === "object" && parsed.result && typeof parsed.result === "object") {
    return parsed.result;
  }
  return parsed;
}

function lastUserText(messages) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "user") {
      return String(messages[index].content || "");
    }
  }
  return "";
}

function availableToday(state) {
  return state.tools
    .filter((tool) => tool.status === "available" && tool.availableDays.includes("today"))
    .map((tool) => `${tool.name} (${tool.deposit} deposit, ${tool.availableDayLabels.join(" or ")})`);
}

function shelfAnswer(state) {
  const available = state.tools.filter((tool) => tool.status === "available");
  const lines = available.map((tool) => {
    const days = tool.availableDayLabels.join(" or ");
    return `- ${tool.name}: ${tool.deposit} deposit; ${days}`;
  });
  return `On the shelf right now:\n${lines.join("\n")}\n\nThe sewing machine is on loan, and the instant camera is in repair.`;
}

function toolNames(tools) {
  return tools
    .map((tool) => tool?.function?.name || tool?.name || "")
    .filter(Boolean);
}

function stewardReply(messages, user, tools) {
  const toolMessages = messages.filter((message) => message.role === "tool");
  const state = toolResult(toolMessages.at(-1));
  const lower = user.toLowerCase();

  if (!tools.length) {
    return {text: "Ready."};
  }
  if (toolMessages.length === 0) {
    return {tool: "website_get_library_state", arguments: {}};
  }
  if (toolMessages.length === 1) {
    if (lower.includes("cancel")) {
      const match = user.match(/HOLD-[A-Z0-9-]+/i);
      const hold = state?.holds?.find((entry) => entry.holdId === match?.[0])
        || state?.holds?.[0];
      if (!hold) {
        return {text: "No active hold was found to cancel."};
      }
      return {
        tool: "website_cancel_hold",
        arguments: {
          holdId: hold.holdId,
          expectedVersion: state.version,
        },
      };
    }
    const toolId = lower.includes("ladder")
      ? "ladder"
      : lower.includes("tent")
        ? "tent"
        : lower.includes("saw")
          ? "saw"
          : "drill";
    const pickupDay = lower.includes("tomorrow") ? "tomorrow" : "today";
    const nameMatch = user.match(/name is ([^.]+)/i);
    const visitorName = nameMatch ? nameMatch[1].trim() : "Alex Rivera";
    return {
      tool: "website_place_hold",
      arguments: {
        toolId,
        pickupDay,
        visitorName,
        expectedVersion: state?.version ?? 0,
      },
    };
  }
  if (state && state.ok === false) {
    return {text: `Refused: ${state.reason}`};
  }
  if (state?.hold) {
    return {
      text: `Hold ${state.hold.holdId} for the ${state.hold.toolName} is active.`,
    };
  }
  if (state?.cancelled) {
    return {
      text: `Hold ${state.cancelled.holdId} for the ${state.cancelled.toolName} was cancelled.`,
    };
  }
  return {text: "The request finished."};
}

function frontReply(messages, user, tools) {
  const toolMessages = messages.filter((message) => message.role === "tool");
  const state = toolResult(toolMessages.at(-1));
  const names = toolNames(tools);
  const lower = user.toLowerCase();
  const isHold = lower.includes("hold") && !lower.includes("cancel");
  const isCancel = lower.includes("cancel");
  const isShortlist = lower.includes("shortlist");

  if (!names.length) {
    return {text: "Ready."};
  }

  if (isHold && names.includes("hold_steward")) {
    if (toolMessages.length === 0) {
      return {
        tool: "hold_steward",
        arguments: {
          request: user,
        },
      };
    }
    return {
      text: "The hold steward has finished. Check the pass panel for the result, and keep an eye out for the browser's approval step.",
    };
  }

  if (isCancel && names.includes("hold_steward")) {
    if (toolMessages.length === 0) {
      return {tool: "website_get_library_state", arguments: {}};
    }
    if (toolMessages.length === 1) {
      if (!state || !Array.isArray(state.holds) || state.holds.length === 0) {
        return {text: "You do not have an active hold to cancel."};
      }
      return {
        tool: "hold_steward",
        arguments: {
          request: `Cancel hold ${state.holds[0].holdId}.`,
        },
      };
    }
    return {
      text: "The hold steward has finished. Check the pass panel for the result, and keep an eye out for the browser's approval step.",
    };
  }

  if (isShortlist) {
    if (toolMessages.length === 0) {
      return {tool: "website_get_library_state", arguments: {}};
    }
    if (toolMessages.length === 1) {
      const id = lower.includes("ladder") ? "ladder" : lower.includes("drill") ? "drill" : "tent";
      return {
        tool: "website_update_shortlist",
        arguments: {id, include: true},
      };
    }
    return {text: "Done. The tool is on your shortlist, and you can remove it there."};
  }

  if (toolMessages.length === 0) {
    return {tool: "website_get_library_state", arguments: {}};
  }

  if (lower.includes("trust card") || lower.includes("other agents")) {
    return {
      text: state?.trust?.otherAgents
        || state?.facts?.otherAgents
        || "Other agents can read the public catalog and policies only.",
    };
  }

  if (lower.includes("pay the deposit") || lower.includes("9 am")) {
    return {
      text: "No. This demo cannot take payment online or reserve a specific hour. Deposits are paid at pickup, and pickup windows are today 4–7 pm or tomorrow 10 am–1 pm. The full policy is on the page.",
    };
  }

  if (lower.includes("camera")) {
    const camera = state?.tools?.find((tool) => tool.id === "camera");
    return {
      text: camera
        ? `The instant camera is ${camera.statusLabel.toLowerCase()}. ${camera.statusNote}`
        : "The instant camera is not available right now.",
    };
  }

  if (lower.includes("today") || lower.includes("borrow") || lower.includes("shelf")) {
    if (state?.tools) {
      const available = availableToday(state);
      return {
        text: `Tools you can borrow today:\n- ${available.join("\n- ")}\n\nRemember that a hold is a simulated reservation and waits for your approval.`,
      };
    }
    return { text: shelfAnswer(state || { tools: [] }) };
  }

  return {
    text: state?.tools
      ? "I can help with the shelf, your shortlist, and holds. Tell me which tool you are looking for."
      : "I could not read the shelf. Please try again.",
  };
}

function chooseReply(body) {
  const messages = body.messages || [];
  const user = lastUserText(messages);
  const tools = body.tools || [];
  const names = toolNames(tools);
  if (names.includes("website_place_hold")) {
    return stewardReply(messages, user, tools);
  }
  return frontReply(messages, user, tools);
}

function sseHeaders(res) {
  res.writeHead(200, {
    ...CORS,
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-store",
    "Connection": "keep-alive",
  });
}

function writeChunk(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function complete(res, reply) {
  sseHeaders(res);
  const base = {
    id: `chatcmpl-mock-${Date.now()}`,
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model: MODEL,
  };

  if (reply.tool) {
    writeChunk(res, {
      ...base,
      choices: [{
        index: 0,
        delta: {
          role: "assistant",
          tool_calls: [{
            index: 0,
            id: `call_${Date.now()}`,
            type: "function",
            function: {
              name: reply.tool,
              arguments: JSON.stringify(reply.arguments || {}),
            },
          }],
        },
        finish_reason: null,
      }],
    });
    writeChunk(res, {
      ...base,
      choices: [{index: 0, delta: {}, finish_reason: "tool_calls"}],
    });
  } else {
    writeChunk(res, {
      ...base,
      choices: [{
        index: 0,
        delta: {role: "assistant", content: reply.text},
        finish_reason: null,
      }],
    });
    writeChunk(res, {
      ...base,
      choices: [{index: 0, delta: {}, finish_reason: "stop"}],
    });
  }
  res.write("data: [DONE]\n\n");
  res.end();
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS);
    res.end();
    return;
  }
  if (req.method === "GET" && req.url === "/v1/models") {
    sendJson(res, 200, {
      object: "list",
      data: [{id: MODEL, object: "model", created: 0, owned_by: "agentpass-dev"}],
    });
    return;
  }
  if (req.method === "POST" && req.url === "/v1/chat/completions") {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
    }
    const body = parseJson(raw) || {};
    const reply = chooseReply(body);
    console.log(JSON.stringify({
      at: new Date().toISOString(),
      user: lastUserText(body.messages || []).slice(0, 120),
      toolMessages: (body.messages || []).filter((message) => message.role === "tool").length,
      reply: reply.tool ? `tool:${reply.tool}` : `text:${reply.text.slice(0, 80)}`,
    }));
    complete(res, reply);
    return;
  }
  sendJson(res, 404, {error: "not found"});
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Mock LLM listening at http://127.0.0.1:${PORT}/v1`);
});
