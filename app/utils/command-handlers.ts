import { formatString } from "./resp-helper.ts";
import type { RESPValue } from "./resp-parser.ts";

const commands: Record<string, (args: RESPValue[]) => string> = {
  PING: () => formatString({ type: "simple", str: "PONG" }),
  ECHO: (args) => {
    if (args.length < 1) {
      return formatString({
        type: "error",
        str: "wrong number of arguments for 'ECHO",
      });
    }

    const argVal = args[0];

    if (argVal === null) {
      return formatString({ type: "bulk", str: null });
    }

    if (argVal instanceof Error) {
      return formatString({ type: "error", str: argVal.message });
    }

    return formatString({ type: "bulk", str: argVal.toString() });
  },
};

export { commands };
