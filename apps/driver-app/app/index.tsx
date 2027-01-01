import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import { useDriver } from '../lib/data'
import { Dashboard } from '../lib/Dashboard'
import { NoWork, Replacement } from '../lib/Special'
import { Verify } from '../lib/Verify'
import Login from './login'

/** The one page everyone can open. It shows what this driver needs first. */
export default function Index() { return useDriver() ? <Inside /> : <Login /> }
function Inside() {
  const { w, active, trip, userId } = useDriver(), h = w!.handover, [seen, setSeen] = useState<string | null>(null)
  useEffect(() => { AsyncStorage.getItem('cf.handover').then((v) => setSeen(v ?? '')) }, [])
  if (!w!.route || !w!.truck) return <NoWork />
  if (h?.status === 'approved' && h.to_driver === userId && active && seen != null && seen !== h.id) return <Replacement done={() => { setSeen(h.id); AsyncStorage.setItem('cf.handover', h.id) }} />
  if (w!.check?.status === 'failed' && !trip) return <Verify />
  return w!.slot && !w!.check && !trip ? <Verify /> : <Dashboard />
}
