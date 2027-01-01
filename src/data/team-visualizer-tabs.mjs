/** Team visualizer tabs. Kitchen Design stays disabled until its own spec lands. */

export const TEAM_TABS = [
  { id: 'furniture', label: 'Furniture', enabled: true },
  { id: 'kitchen', label: 'Kitchen Design (coming soon)', enabled: false },
];

export function enabledTeamTab(id) {
  const wanted = String(id || 'furniture');
  const tab = TEAM_TABS.find((row) => row.id === wanted);
  if (tab?.enabled) return tab.id;
  return TEAM_TABS.find((row) => row.enabled)?.id || 'furniture';
}
