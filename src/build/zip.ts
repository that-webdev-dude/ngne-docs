// Writes a ZIP archive with Node's own compression, so the downloads need no dependency.
import { crc32, deflateRawSync } from "node:zlib";

export interface ZipFile {
  /** Path in the archive, with `/` between folders. */
  name: string;
  content: Buffer;
}

/** ZIP version 2.0: folders and Deflate. */
const VERSION = 20;
/** General purpose flag 11: names are UTF-8. */
const UTF8_NAMES = 0x0800;
const DEFLATE = 8;
/** 1 January 1980, the earliest date the format holds: the same files always give the same archive. */
const DATE = 0x0021;
const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_DIRECTORY = 0x06054b50;

/** The archive of the files, in the order given. */
export function zip(files: readonly ZipFile[]): Buffer {
  const entries: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const { name, content } of files) {
    const nameBytes = Buffer.from(name, "utf8");
    const data = deflateRawSync(content, { level: 9 });

    // The fields that the local header and the central directory share.
    const shared = Buffer.alloc(26);
    shared.writeUInt16LE(VERSION, 0);
    shared.writeUInt16LE(UTF8_NAMES, 2);
    shared.writeUInt16LE(DEFLATE, 4);
    shared.writeUInt16LE(DATE, 8);
    shared.writeUInt32LE(crc32(content), 10);
    shared.writeUInt32LE(data.length, 14);
    shared.writeUInt32LE(content.length, 18);
    shared.writeUInt16LE(nameBytes.length, 22);

    const local = Buffer.alloc(4);
    local.writeUInt32LE(LOCAL_HEADER);
    entries.push(local, shared, nameBytes, data);

    const central = Buffer.alloc(6);
    central.writeUInt32LE(CENTRAL_HEADER);
    central.writeUInt16LE(VERSION, 4);
    // No comment, no attributes, first disk; then where the local header starts.
    const position = Buffer.alloc(14);
    position.writeUInt32LE(offset, 10);
    directory.push(central, shared, position, nameBytes);

    offset += local.length + shared.length + nameBytes.length + data.length;
  }

  const end = Buffer.alloc(22);
  end.writeUInt32LE(END_OF_DIRECTORY);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.reduce((size, part) => size + part.length, 0), 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...entries, ...directory, end]);
}
