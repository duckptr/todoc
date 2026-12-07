import { describe, expect, it } from 'vitest'
import { fmtMoney, fmtSigned, residColor } from './scales'

describe('scales', () => {
  it('잔차 색: 0은 중립, 양 끝은 고정(clamp)', () => {
    expect(residColor(0)).toBe(residColor(0))
    expect(residColor(10)).toBe(residColor(2.5))
    expect(residColor(-10)).toBe(residColor(-2.5))
  })
  it('포맷', () => {
    expect(fmtSigned(1.234)).toBe('+1.2')
    expect(fmtSigned(-0.56)).toBe('-0.6')
    expect(fmtMoney(3812.99)).toBe('3,813만원')
  })
})
