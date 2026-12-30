import api from './modules/api.ts'
import intro from './modules/intro.ts'

const sidebar = {
  '/api/': api,
  '/': intro,
}

export { sidebar }
export default sidebar
