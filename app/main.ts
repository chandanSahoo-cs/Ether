import * as net from "net";
import { parseMultipleRESP } from "./lib/resp-parser";
import { formatString } from "./lib/resp-helper";
import { commands } from "./lib/command-handlers";

console.log("Logs from your program will appear here!");

const server: net.Server = net.createServer((connection: net.Socket) => {
  console.log("Client connected");

  connection.on("data", (data: Buffer) => {
    const message = data.toString().trim();
    console.log("Raw message recieved: ", JSON.stringify(message));

    const parsedStrings = parseMultipleRESP(message);
    const output = [];

    for (const ps in parsedStrings) {
      if (ps === null) {
        output.push(formatString({ type: "bulk", str: null }));
        continue;
      }

      const [cmd, ...args] = ps;
      cmd.toUpperCase();

      const handler = commands[cmd];

      if (!handler) {
        output.push(formatString({ type: "error", str: "Command not found" }));
      }

      const resString = handler(args);
      output.push(resString);
    }

    for (const res in output) {
      connection.write(res);
    }
  });
});

server.listen(6379, "127.0.0.1");
