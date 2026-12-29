import { Card, Logo, Row, Screen, T, Tag, useApp } from '@cleenfleet/ui'
import type { ReactNode } from 'react'
import { View } from 'react-native'
/** Pages with the brand bar and one card, as Figma uses after an action. */
export function Branded({ title, children }: { title: string; children: ReactNode }) {
  const { c } = useApp()
  return <Screen head={<View style={{ backgroundColor: c.card, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16, gap: 8, borderBottomWidth: 1, borderColor: c.line }}><Row gap={6}><Logo w={46} /><T f="M8" s={20} color={c.accent}>CleenFleet</T></Row><T f="M8" s={27} accessibilityRole="header">{title}</T></View>}>{children}</Screen>
}
export const DoneCard = ({ tag, title, text, foot }: { tag: string; title: string; text: string; foot?: string }) => { const { c } = useApp(); return <Card style={{ gap: 10 }}><Tag text={tag} /><T f="M8" s={22}>{title}</T><T s={15} h={22} color={c.muted}>{text}</T>{foot && <T s={13} color={c.muted}>{foot}</T>}</Card> }
