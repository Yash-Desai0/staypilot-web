// Static hosting uses hash routes, including the scenario, so a refresh never needs a rewrite.
export const hostedDemo = document.documentElement.hasAttribute('data-hosted-demo');
const search = hostedDemo ? window.location.hash.split('?')[1] : window.location.search;
const scenario = new URLSearchParams(search).get('demo');
export const guided = hostedDemo ? scenario !== 'standard' : scenario === '204';

function scenarioQuery(useGuide: boolean) {
  if (hostedDemo) return useGuide ? '' : '?demo=standard';
  return useGuide ? '?demo=204' : '';
}

export const previewQuery = scenarioQuery(guided);
export const alternatePreview = (hostedDemo ? './#' : '') + '/overview' + scenarioQuery(!guided);
