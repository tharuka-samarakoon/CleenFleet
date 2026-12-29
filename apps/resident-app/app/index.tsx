import { useResident } from '../lib/data'
import { Home } from '../lib/Home'
import AreaPage from './area'
import Login from './login'
/** The one page everyone can open. It shows what this person needs first. */
export default function Index() {
  const r = useResident()
  return !r ? <Login /> : r.home.data?.needs_home ? <AreaPage /> : <Home />
}
