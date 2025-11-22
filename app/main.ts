import * as net from "net";
import { parseMultipleRESP } from "./utils/resp-parser.ts";
import { formatString } from "./utils/resp-helper.ts";
import { commands } from "./utils/command-handlers.ts";

console.log("Ether is running");

const server: net.Server = net.createServer((connection: net.Socket) => {
  console.log("Client connected");

  try {
    connection.on("data", (data: Buffer) => {
      const message = data.toString().trim();
      console.log("Raw message recieved: ", JSON.stringify(message));

      const parsedStrings = parseMultipleRESP(message);
      const output = [];

      for (const ps of parsedStrings) {
        if (ps === null) {
          output.push(formatString({ type: "bulk", str: null }));
          continue;
        }

        if (!Array.isArray(ps) || ps.length < 0) {
          output.push(formatString({ type: "error", str: "Invalid command" }));
          continue;
        }

        const [cmd, ...args] = ps;
        const cmdStr = String(cmd).toUpperCase();

        const handler = commands[cmdStr];

        if (!handler) {
          output.push(
            formatString({ type: "error", str: "Command not found" })
          );
          continue;
        }

        const resString = handler(args);
        output.push(resString);
      }

      for (const res of output) {
        connection.write(res);
      }
    });
  } catch (error) {
    connection.write(
      formatString({ type: "error", str: (error as Error).message })
    );
  }
});

server.listen(6379, "127.0.0.1", () => {
  console.log("Server is running");
});
