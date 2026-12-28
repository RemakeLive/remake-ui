// Run with Bun and a RemakeLive Studio checkout. Keep its registry out of the UI package.
import { resolve } from 'node:path';

const checkout = process.argv[2];
if (!checkout) throw new Error('Usage: bun scripts/sync-tutorials.ts /path/to/remakelive-studio');
const web = resolve(checkout, 'src/web');
const { tourRegistry, tourCatalogs } = await import(resolve(web, 'features/guided-help/model/registry.ts'));
const { tourCategory } = await import(resolve(web, 'features/guided-help/model/tutorial-taxonomy.ts'));
const { demoTutorialIds, demoTourScenarios } = await import(resolve(web, 'demo/tours.ts'));
const guides = demoTutorialIds.map((id: string) => {
  const tour = tourRegistry[id];
  // Mirror tests/site/tours.spec.ts. The demo omits the signed installation backend.
  const steps = tour.steps.filter((step: { demo?: boolean; requiredCapabilities: string[] }) =>
    step.demo !== false && !step.requiredCapabilities.includes('plugins.packages.install'));
  const copy = (locale: string) => {
    const catalog = tourCatalogs[locale];
    return {
      ...catalog.card[id],
      steps: steps.map((step: { id: string }) => catalog[id][step.id].title),
    };
  };
  return {
    id, category: tourCategory(tour), route: tour.route, scenario: demoTourScenarios[id],
    stepIds: steps.map((step: { id: string }) => step.id),
    es: copy('es'), en: copy('en'),
  };
});
await Bun.write(new URL('../demo/tutorials/tours.json', import.meta.url), JSON.stringify({ guides }, null, 2) + '\n');
