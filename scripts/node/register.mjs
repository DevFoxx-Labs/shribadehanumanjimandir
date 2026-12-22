// `node --import ./scripts/node/register.mjs …`: installs the TypeScript loader (see ts-loader.mjs).
import { register } from "node:module";

register("./ts-loader.mjs", import.meta.url);
