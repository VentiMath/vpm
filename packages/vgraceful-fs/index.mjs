import fs from "./index.cjs";
export default fs;
export const {
  gracefulify,
  access,
  existsSync,
  readFile,
  readFileSync,
  writeFile,
  writeFileSync,
  appendFile,
  copyFile,
  readdir,
  readdirSync,
  stat,
  lstat,
  readlink,
  open,
  close,
  closeSync,
  read,
  readSync,
  write,
} = fs;
