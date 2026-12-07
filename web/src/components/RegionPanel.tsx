import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import * as Tabs from '@radix-ui/react-tabs'
import * as Tooltip from '@radix-ui/react-tooltip'
import { Activity, Stethoscope, TrendingDown, TrendingUp, Users, Wallet, X } from 'lucide-react'
import { INDICATORS, LABEL, meta, clusterName, CLUSTER_COLORS, type Region } from '../data'
import { fmt1, fmtMoney, fmtSigned, valueColor } from '../scales'
import InfoTip from './ui/InfoTip'

/** 지표 막대 위치: 전국 최소~최대 대신 중앙값 ± 3*IQR 범위로 정규화 */
function pos(indicator: string, v: number) {
  const n = meta.national[indicator]
  const iqr = n.q75 - n.q25
  const lo = n.median - 3 * iqr
  const hi = n.median + 3 * iqr
  return Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100))
}

const tabCls =
  'flex-1 inline-flex items-center justify-center gap-1.5 rounded-[9px] px-3 py-2 text-[13px] font-semibold text-muted transition-[color,background-color,box-shadow] duration-200 hover:text-ink data-[state=active]:bg-white data-[state=active]:text-brand-800 data-[state=active]:shadow-[0_1px_2px_rgb(11_31_26/0.08),0_0_0_1px_rgb(16_185_129/0.25)]'

function Indicators({ region }: { region: Region }) {
  return (
    <div>
      <h3 className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
        건강지표 (연령표준화율)
        <InfoTip label="건강지표 막대">
          세로선은 전국 중앙값, 점선은 소득·고령화 수준으로 예측한 값, 점은 실제 값입니다. 점이 점선보다 오른쪽이면 예측보다
          높습니다(나쁨).
        </InfoTip>
      </h3>
      <ul className="mt-1">
        {INDICATORS.map((k) => (
          <li key={k}>
            <Tooltip.Root delayDuration={80}>
              <Tooltip.Trigger asChild>
                <div
                  tabIndex={0}
                  role="group"
                  aria-label={`${LABEL[k]}: 실제 ${fmt1(region[k])}%, 예측 ${fmt1(region[`${k}_pred`])}%, 전국 중앙값 ${fmt1(meta.national[k].median)}%`}
                  className="group -mx-2 grid grid-cols-[7.5em_1fr_4.2em] items-center gap-3 rounded-lg px-2 py-2.5 text-[13.5px] outline-none transition-colors duration-200 hover:bg-subtle focus-visible:bg-subtle"
                >
                  <span className="text-ink-2">{LABEL[k]}</span>
                  <div className="relative h-1.5 rounded-full bg-neutral" aria-hidden>
                    <span
                      className="absolute -top-[5px] h-4 w-[2px] -translate-x-1/2 rounded bg-ink"
                      style={{ left: `${pos(k, meta.national[k].median)}%` }}
                    />
                    <span
                      className="absolute -top-[5px] h-4 -translate-x-1/2 border-l-2 border-dashed border-muted transition-[left] duration-500 ease-[var(--ease-soft)]"
                      style={{ left: `${pos(k, region[`${k}_pred`])}%` }}
                    />
                    <span
                      className="absolute -top-[5px] size-4 -translate-x-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(15_29_43/0.15),0_2px_4px_rgb(15_29_43/0.15)] transition-[left,background-color,transform] duration-500 ease-[var(--ease-soft)] group-hover:scale-125"
                      style={{ left: `${pos(k, region[k])}%`, background: valueColor(k)(region[k]) }}
                    />
                  </div>
                  <span className="num text-right">
                    <span className="font-bold text-ink">{fmt1(region[k])}%</span>
                    <span className="block text-[11.5px] text-muted">예측 {fmt1(region[`${k}_pred`])}</span>
                  </span>
                </div>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="top"
                  sideOffset={4}
                  className="tip z-[60] min-w-[190px] rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[12.5px] shadow-[var(--shadow-pop)]"
                >
                  <p className="font-semibold text-ink">
                    {region.sigungu} · {LABEL[k]}
                  </p>
                  <dl className="num mt-1.5 grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 text-ink-2">
                    <dt>실제 값</dt>
                    <dd className="text-right font-bold text-ink">{fmt1(region[k])}%</dd>
                    <dt>예측 값</dt>
                    <dd className="text-right">{fmt1(region[`${k}_pred`])}%</dd>
                    <dt>전국 중앙값</dt>
                    <dd className="text-right">{fmt1(meta.national[k].median)}%</dd>
                    <dt>예측 대비</dt>
                    <dd className={'text-right font-semibold ' + (region[`${k}_resid_z`] > 0 ? 'text-worse' : 'text-better')}>
                      {fmtSigned(region[`${k}_resid_z`])} SD
                    </dd>
                  </dl>
                  <Tooltip.Arrow className="fill-white" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted" aria-hidden>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-[2px] rounded bg-ink" /> 전국 중앙값
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 border-l-2 border-dashed border-muted" /> 소득{meta.has_aged_ratio ? '·고령화' : ''}로 예측한 값
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-ink-2" /> 실제 값
        </span>
      </div>
    </div>
  )
}

function Programs({ region }: { region: Region }) {
  const programs = region.programs ?? []
  return (
    <div>
      <h3 className="text-[13px] font-bold text-ink">우선 검토할 보건 프로그램</h3>
      {programs.length === 0 && (
        <p className="mt-2 rounded-xl bg-subtle px-4 py-3 text-[13.5px] text-muted">전국 상위 25%이거나 예측보다 크게 나쁜 지표가 없습니다.</p>
      )}
      <ul className="mt-2 space-y-2">
        {programs.map((p, i) => (
          <li
            className="card lift animate-fade-in rounded-xl border border-line border-l-[3px] border-l-worse px-4 py-3"
            style={{ animationDelay: `${i * 50}ms` }}
            key={p.indicator}
          >
            <p className="text-[14px] font-semibold text-ink">{p.title}</p>
            <p className="mt-0.5 text-[12.5px] font-medium text-worse">
              {LABEL[p.indicator]}: {p.reason}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{p.desc}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
        지표가 전국 상위 25%이거나 예측보다 1 표준편차 이상 높을 때 제시하는 검토 후보이며, 의료적 권고가 아닙니다.
      </p>
    </div>
  )
}

/**
 * 선택한 시군 상세. 넓은 화면은 오른쪽 Drawer, 좁은 화면은 Bottom Sheet.
 * 화면 위에 떠 있어(fixed) 지도와 아래 콘텐츠의 배치를 밀지 않으며, 내용은 패널 안에서 따로 스크롤된다.
 */
export default function RegionDrawer({ region, onClose }: { region: Region | null; onClose: () => void }) {
  const [tab, setTab] = useState('indicators')

  useEffect(() => {
    if (!region) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [region, onClose])

  if (!region) return null
  const worse = region.burden_resid_z > 0
  const nProg = region.programs?.length ?? 0

  // 페이지 전환 애니메이션(transform)이 fixed 기준을 바꾸지 않도록 body에 붙인다
  return createPortal(
    <aside
      aria-label="선택한 시군 상세"
      className="drawer fixed inset-x-0 bottom-0 z-40 flex max-h-[58dvh] flex-col overflow-hidden rounded-t-[24px] border border-line bg-white shadow-[0_-20px_50px_-20px_rgb(11_31_26/0.35)] lg:inset-x-auto lg:top-[76px] lg:right-4 lg:bottom-4 lg:max-h-none lg:w-[400px] lg:rounded-[24px] lg:shadow-[0_30px_70px_-25px_rgb(11_31_26/0.45)]"
    >
      <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-line-strong lg:hidden" aria-hidden />

      <div key={region.sigungu} className="shrink-0 animate-fade-in border-b border-line bg-gradient-to-br from-brand-50 via-white to-white px-5 pb-4 pt-3 lg:pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11.5px] font-semibold tracking-[0.06em] text-brand-700 uppercase">선택한 시군</p>
            <h2 className="mt-0.5 text-[24px] font-extrabold tracking-[-0.02em] text-ink">{region.sigungu}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-ink-2 shadow-[0_0_0_1px_var(--color-line)]">
              <span aria-hidden className="size-2 rounded-full" style={{ background: CLUSTER_COLORS[region.cluster] }} />
              {clusterName(region.cluster)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="상세 닫기"
              className="flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-subtle hover:text-ink active:scale-95"
            >
              <X size={18} aria-hidden />
            </button>
          </div>
        </div>

        <div
          className={
            'mt-3 flex gap-3 rounded-2xl px-3.5 py-3 text-[13px] leading-relaxed text-ink ring-1 ' +
            (worse ? 'bg-worse-soft ring-red-100' : 'bg-better-soft ring-blue-100')
          }
        >
          <span className={'icon-tile size-8 shrink-0 bg-white ' + (worse ? 'text-worse' : 'text-better')}>
            {worse ? <TrendingUp size={16} aria-hidden /> : <TrendingDown size={16} aria-hidden />}
          </span>
          <p>
            비슷한 {meta.has_aged_ratio ? '소득·고령화' : '소득'} 수준의 지역보다 건강지표가{' '}
            <strong className="font-bold">{worse ? '나쁩니다' : '좋습니다'}</strong>{' '}
            <span className="num">({fmtSigned(region.burden_resid_z)})</span>. 전국 {meta.n_regions}곳 중 건강부담{' '}
            <span className="num">{region.rank_burden}</span>위입니다.
          </p>
        </div>

        <dl className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 ring-1 ring-line">
            <Wallet size={15} className="shrink-0 text-brand-700" aria-hidden />
            <div>
              <dt className="text-[11px] text-muted">1인당 평균 총급여</dt>
              <dd className="num text-[14px] font-bold text-ink">{fmtMoney(region.income)}</dd>
            </div>
          </div>
          {region.aged_ratio != null && (
            <div className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 ring-1 ring-line">
              <Users size={15} className="shrink-0 text-brand-700" aria-hidden />
              <div>
                <dt className="text-[11px] text-muted">고령인구비율</dt>
                <dd className="num text-[14px] font-bold text-ink">{fmt1(region.aged_ratio)}%</dd>
              </div>
            </div>
          )}
        </dl>
      </div>

      <Tabs.Root value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
        <Tabs.List aria-label="상세 정보" className="mx-5 mt-3 flex shrink-0 gap-1 rounded-xl bg-subtle p-1 ring-1 ring-line/70">
          <Tabs.Trigger value="indicators" className={tabCls}>
            <Activity size={14} aria-hidden /> 건강지표
          </Tabs.Trigger>
          <Tabs.Trigger value="programs" className={tabCls}>
            <Stethoscope size={14} aria-hidden /> 보건 프로그램
            <span className="num rounded-full bg-worse-soft px-1.5 text-[11px] font-bold text-worse">{nProg}</span>
          </Tabs.Trigger>
        </Tabs.List>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-4">
          <Tabs.Content value="indicators" className="outline-none">
            <Indicators region={region} />
          </Tabs.Content>
          <Tabs.Content value="programs" className="outline-none">
            <Programs region={region} />
            <Link className="mt-4 inline-block font-semibold text-brand-800 underline"
              to={`/analysis?region=${encodeURIComponent(region.sigungu)}`}>분석 근거와 후보 선정 기준</Link>
          </Tabs.Content>
        </div>
      </Tabs.Root>
    </aside>,
    document.body,
  )
}
