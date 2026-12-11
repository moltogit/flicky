import { z } from 'zod';

// Zod usa `new Function` para su JIT; con CSP estricta eso genera errores
// de consola en Firefox. `jitless` mantiene la validación sin eval.
z.config({ jitless: true });
