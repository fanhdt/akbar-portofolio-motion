import type { SchemaTypeDefinition } from "@sanity/types";

import project from "./project";

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [project],
};
