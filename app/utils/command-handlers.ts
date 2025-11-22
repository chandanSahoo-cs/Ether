/*
PX milliseconds → Set expiry in milliseconds.

EX seconds → Set expiry in seconds.

NX → Only set the key if it does not exist.

XX → Only set the key if it already exists.
*/

import { getEntry, setEntry } from "../lib/store.ts";
import { formatString } from "./resp-helper.ts";
import type { RESPValue } from "./resp-parser.ts";

function validateString(arg: RESPValue): { valid: boolean; str?: string } {
  if (arg === null) {
    return { valid: false, str: formatString({ type: "bulk", str: null }) };
  }

  if (arg instanceof Error) {
    return {
      valid: false,
      str: formatString({ type: "error", str: arg.message }),
    };
  }

  if (Array.isArray(arg)) {
    return { valid: false, str: formatString({ type: "bulk", str: "-1" }) };
  }

  return { valid: true };
}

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

    const { valid, str } = validateString(argVal);

    if (!valid) {
      return str!;
    }

    return formatString({ type: "bulk", str: argVal!.toString() });
  },

  SET: (args) => {
    if (args.length < 2) {
      return formatString({
        type: "error",
        str: "wrong number of arguments for 'SET'",
      });
    }

    for (const val of args) {
      const { valid, str } = validateString(val);
      if (!valid) {
        return str!;
      }
    }

    const [key, value, ...rest] = args as string[];

    let expiry: number | undefined=0;
    let nx = false;
    let xx = false;

    for (let i = 0; i < rest.length; i++) {
      const opt = rest[i].toUpperCase();

      switch (opt) {
        case "PX":
          const pxVal = parseInt(rest[i + 1], 10);
          if (isNaN(pxVal)) {
            return formatString({ type: "error", str: "Invalid PX expiry" });
          }
          expiry += Date.now() + pxVal;
          i++;
          break;

        case "EX":
          const exVal = parseInt(rest[i + 1], 10);
          if (isNaN(exVal)) {
            return formatString({ type: "error", str: "Invalid EX expiry" });
          }
          expiry += Date.now() + exVal * 1000;
          i++;
          break;

        case "NX":
          nx = true;
          break;

        case "XX":
          xx = true;
          break;

        default:
          return formatString({ type: "error", str: `Invalid option ${opt}` });
      }
    }

    const exists = getEntry(key) !== null;

    if (nx && exists) {
      return formatString({ type: "bulk", str: null });
    }

    if (xx && !exists) {
      return formatString({ type: "bulk", str: null });
    }

    setEntry(key, { value, expiry });
    return formatString({ type: "simple", str: "OK" });
  },

  GET: (args) => {
    if (args.length < 1) {
      return formatString({
        type: "error",
        str: "wrong number of arguments for 'GET'",
      });
    }
    const [key] = args as string[];
    const { valid, str } = validateString(key);
    if (!valid) {
      return str!;
    }

    return formatString({ type: "bulk", str: getEntry(key!) });
  },
};

export { commands };
