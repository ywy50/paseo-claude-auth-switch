import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const DEFAULT_KEY_FILE = "~/.secrets/paseo-claudeapi";
export const keyId = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/, "Invalid key file identifier.");
export const keyPath = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) => /^(?:~[\\/]|\/|[A-Za-z]:[\\/]|\\\\)/.test(value),
    "Use an absolute path or a path starting with ~/ on the daemon machine.",
  );
export const keyFileSchema = z.object({
  id: keyId,
  name: z.string().trim().min(1, "Give each key file a name."),
  path: keyPath,
});
export type KeyFile = z.infer<typeof keyFileSchema>;
export const defaultKeyFiles: KeyFile[] = [
  { id: "default", name: "API key", path: DEFAULT_KEY_FILE },
];

export const preferences = defineSettings({
  id: "credentials",
  scope: "host",
  version: 2,
  schema: z
    .object({
      keyFiles: z
        .array(keyFileSchema)
        .min(1, "Add at least one API key file.")
        .default(defaultKeyFiles),
    })
    .superRefine(({ keyFiles }, context) => {
      const ids = new Set<string>(),
        names = new Set<string>();
      keyFiles.forEach((key, index) => {
        if (ids.has(key.id))
          context.addIssue({
            code: "custom",
            path: ["keyFiles", index, "id"],
            message: "Each key file needs a unique identifier.",
          });
        if (names.has(key.name.toLowerCase()))
          context.addIssue({
            code: "custom",
            path: ["keyFiles", index, "name"],
            message: "Use a different name for each key file.",
          });
        ids.add(key.id);
        names.add(key.name.toLowerCase());
      });
    }),
  migrate: (values, fromVersion) => {
    if (fromVersion !== 1)
      throw new Error("Unsupported Claude Auth Switch settings version.");
    const old = z
      .object({ keyFile: keyPath.default(DEFAULT_KEY_FILE) })
      .parse(values);
    return {
      keyFiles: [{ id: "default", name: "API key", path: old.keyFile }],
    };
  },
});
