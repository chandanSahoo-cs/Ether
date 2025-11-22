/*
Simple string : "+"
Error : "-ERR"
Bulk String: "$<len>"
Integer: ":"
*/

type FormatStringType =
  | {
      type: "simple" | "error";
      str: string;
    }
  | {
      type: "bulk";
      str: string | null;
    }
  | {
      type: "int";
      num: number;
    }
  | {
      type: "array";
      items: Array<string | null>;
    };

function simpleStringResponse(str: string) {
  return `+${str}\r\n`;
}

function errorStringResponse(str: string) {
  return `-${str}\r\n`;
}

function bulkStringResponse(str: string | null) {
  if (str === null) return "$-1\r\n";
  return `$${str.length}\r\n${str}\r\n`;
}

function integerResponse(num: number) {
  return `:${num}\r\n`;
}

function arrayResponse(items: Array<string | null>) {
  let out = `*${items.length}\r\n`;
  for (const item of items) {
    out += bulkStringResponse(item);
  }
  return out;
}

function formatString(obj: FormatStringType) {
  switch (obj.type) {
    case "simple":
      return simpleStringResponse(obj.str);

    case "bulk":
      return bulkStringResponse(obj.str);

    case "error":
      return errorStringResponse(obj.str);

    case "int":
      return integerResponse(obj.num);

    case "array":
      return arrayResponse(obj.items);
  }
}

export { formatString, type FormatStringType };
