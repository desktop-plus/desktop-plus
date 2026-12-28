import { RepositoryIcons } from '../octicons/repository-icon'

export const DefaultKey = 'default'
const IconKeys = [DefaultKey, ...RepositoryIcons] as const
type IconKey = typeof IconKeys[number]

const IconAliases: Readonly<Record<IconKey, ReadonlyArray<string>>> = {
  [DefaultKey]: [],
  repo: ['repository'],
  repoForked: ['forked repository'],
  lock: ['private', 'security'],
  deviceDesktop: ['computer', 'monitor'],
  markGithub: ['octocat'],
  book: ['documentation', 'manual'],
  bookmark: [],
  briefcase: ['work', 'business'],
  beaker: ['experiment', 'science', 'lab'],
  bug: ['issue', 'debug'],
  code: ['brackets', 'programming', 'development'],
  codeSquare: [],
  codeReview: [],
  terminal: ['console', 'shell', 'command line', 'cli'],
  database: ['storage', 'sql'],
  server: ['backend', 'hosting'],
  cloud: ['hosting', 'saas'],
  container: ['docker', 'virtualization'],
  cpu: ['processor', 'chip'],
  package_: ['box', 'library', 'dependency', 'module'],
  stack: ['layers'],
  cache: ['memory'],
  rocket: ['launch', 'space'],
  flame: ['fire'],
  zap: ['lightning', 'bolt'],
  star: ['favorite'],
  heart: ['love'],
  sparkle: ['magic'],
  diamond: ['gem'],
  gear: ['settings', 'preferences'],
  tools: ['wrench', 'screwdriver'],
  sliders: ['adjustments', 'settings'],
  plug: [],
  globe: ['world', 'earth', 'web'],
  home: ['house'],
  organization: ['company', 'building'],
  people: ['team', 'users'],
  person: ['user'],
  mail: ['email', 'envelope'],
  bell: ['notification'],
  megaphone: ['announcement'],
  broadcast: ['radio', 'signal'],
  calendar: ['date'],
  clock: ['time', 'wait'],
  stopwatch: ['timer'],
  archive: ['backup'],
  fileDirectory: ['folder'],
  file: ['document'],
  fileCode: [],
  image: ['picture', 'photo'],
  video: ['movie', 'film'],
  deviceMobile: ['phone'],
  deviceCamera: ['photo'],
  browser: ['website', 'frontend', 'web'],
  apps: ['grid'],
  graph: ['chart', 'statistics'],
  pulse: ['heartbeat', 'activity'],
  shield: ['security', 'protection'],
  shieldLock: ['security', 'privacy'],
  key: [],
  telescope: ['astronomy', 'space'],
  lightBulb: ['idea', 'inspiration'],
  northStar: ['compass', 'navigation'],
  paintbrush: ['art', 'design', 'theme'],
  pencil: ['edit', 'write'],
  note: [],
  typography: ['font', 'text'],
  project: ['kanban', 'board'],
  table: ['spreadsheet'],
  checklist: ['todo', 'tasks'],
  workflow: ['automation', 'pipeline'],
  hubot: ['robot', 'astronaut', 'helmet'],
  copilot: ['ai', 'assistant'],
  dependabot: ['robot', 'dependencies'],
  squirrel: ['animal', 'nut'],
  ruby: ['gem'],
  mortarBoard: [
    'graduation',
    'education',
    'student',
    'cap',
    'school',
    'university',
    'learning',
  ],
  trophy: ['award', 'cup'],
  gift: ['present'],
  tag: ['label'],
  milestone: ['roadmap'],
  flag: [],
  goal: ['target'],
  moon: ['night', 'dark'],
  sun: ['day', 'light'],
  gitBranch: ['version control'],
  gitMerge: [],
  infinity: ['loop', 'forever'],
  eye: ['watch', 'view'],
  link: ['chain', 'url'],
  pin: ['pushpin', 'thumbtack'],
  smiley: ['emoji', 'happy'],
  thumbsup: ['thumbs up', 'like'],
  commentDiscussion: ['chat', 'conversation'],
  verified: ['checkmark', 'badge'],
}

/** Turns a color or icon key into a label, e.g. 'repoForked' into 'Repo forked'. */
export function getLabel(key: string) {
  const words = key
    .replace(/_+$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function filterIconKeys(search: string): ReadonlyArray<IconKey> {
  const query = search.trim().toLowerCase()
  if (query === '') {
    return IconKeys
  }

  return IconKeys.filter(
    key =>
      getLabel(key).toLowerCase().includes(query) ||
      key.toLowerCase().includes(query) ||
      IconAliases[key].some(alias => alias.includes(query))
  )
}
