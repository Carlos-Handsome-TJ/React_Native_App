declare module "node-forge/lib/x509" {
  import type { pki } from "node-forge";

  export const publicKeyFromPem: typeof pki.publicKeyFromPem;
}

declare module "node-forge/lib/sha256" {
  import type { md } from "node-forge";

  export const create: typeof md.sha256.create;
}

declare module "node-forge/lib/util" {
  import type { util } from "node-forge";

  export const encode64: typeof util.encode64;
  export const encodeUtf8: typeof util.encodeUtf8;
}
