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

    const [key, value, opt, optVal] = args as string[];

    let expiry: number | undefined;

    if (opt && typeof opt === "string") {
      const optType = opt.toUpperCase();

      const expiryVal = parseInt(optVal, 10);

      switch (optType) {
        case "PX":
          if (!optVal)
            return formatString({ type: "error", str: "Expiry not provided" });
          if (isNaN(expiryVal)) {
            return formatString({ type: "error", str: "Invalid expiry value" });
          }
          expiry = Date.now() + expiryVal;
          setEntry(key, { value, expiry });
          break;
          
          case "EX":
          if (!optVal)
            return formatString({ type: "error", str: "Expiry not provided" });
          if (isNaN(expiryVal)) {
            return formatString({ type: "error", str: "Invalid expiry value" });
          }
          expiry = Date.now() + expiryVal * 1000;
          setEntry(key, { value, expiry });
          break;

        case "NX":
          const val = getEntry(key);
          if (val === null) {
            setEntry(key, { value, expiry });
          }
          break;

        case "XX":
          setEntry(key, { value, expiry });
          break;

        default:
          return formatString({ type: "error", str: "Invalid option" });
      }
    } else {
      setEntry(key, { value });
    }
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
