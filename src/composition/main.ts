import '../style.css';
import { boot } from '../ui/app';

void boot().catch((error: unknown) => {
  console.error(error);
  const hint = document.querySelector('#hint');
  if (hint !== null) {
    hint.textContent = error instanceof Error ? error.message : 'No se pudo arrancar Flicky';
  }
});
