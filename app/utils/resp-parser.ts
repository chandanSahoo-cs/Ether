type RESPValue = string | number | Error | null | RESPValue[];

function parseRESP(
  input: string,
  startOffset = 0
): { value: RESPValue; nextOffset: number } {
  let offset = startOffset;

  function readline() {
    const end = input.indexOf("\r\n", offset);
    if (end === -1) {
      return null;
    }

    const line = input.slice(offset, end);
    offset = end + 2;
    return line;
  }

  function parse(): RESPValue {
    const prefix = input[offset];
    if (!prefix) {
      return null;
    }

    // Simple string
    if (prefix === "+") {
      offset++;
      return readline();
    }

    // Bulk string
    if (prefix === "$") {
      offset++;
      const lenLine = readline();
      if (lenLine === null) return null;

      const len = parseInt(lenLine, 10);
      if (len === -1) return null;
      if (isNaN(len))
        throw new Error(`RESP Error: Invalid bulk length "${lenLine}"`);
      if (len < 0) {
        return null;
      }

      if (offset + len > input.length) {
        return null;
      }

      const value = input.slice(offset, offset + len);

      //   if (
      //     offset + len + 2 > input.length ||
      //     input.slice(offset + len, offset + len + 2) !== "\r\n"
      //   ) {
      //     return null;
      //   }

      offset += len + 2;

      return value;
    }

    // Error string
    if (prefix === "-") {
      offset++;
      const line = readline();
      if (line === null) return null;
      if (!line.length) {
        return null;
      }

      return new Error(line);
    }

    // Integer
    if (prefix === ":") {
      offset++;
      const line = readline();
      if (line === null) return null;
      const n = parseInt(line, 10);
      if (isNaN(n)) throw new Error(`RESP Error: Invalid integer "${line}"`);
      return n;
    }

    // Array
    if (prefix === "*") {
      offset++;
      const line = readline();
      if (line === null) return null;

      const count = parseInt(line, 10);
      if (isNaN(count))
        throw new Error(`RESP Error: Invalid array length "${line}"`);
      if (count === -1) return null;

      if (count < 0) return null;


      const items: RESPValue[] = [];

      for (let i = 0; i < count; i++) {
        if (offset >= input.length) {
          return null;
        }
        const item = parse();
        if (item === null) return null;
        items.push(item);
      }


      return items;
    }

    throw new Error(`RESP Error: Unknow RESP type prefix: ${prefix}`);
  }

  const value = parse();

  return { value, nextOffset: offset };
}

function parseMultipleRESP(input: string): RESPValue[] {
  let offset = 0;
  const output: RESPValue[] = [];
  while (offset < input.length) {
    const { value, nextOffset } = parseRESP(input, offset);
    if (value === null) break;
    output.push(value);
    offset = nextOffset;
  }


  return output;
}

export { parseRESP, parseMultipleRESP, type RESPValue };
