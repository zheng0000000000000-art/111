/*
 * 트릭컬 전투 공식의 순수 계산 단계.
 * 출처: https://tr.triple-lab.com/dealdesc (공컷·치피 곡선 및 피해 항목)
 * 캐릭터 성장치/스킬 타수/난이도/무작위 판정은 이 모듈에 포함하지 않는다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TrickcalCombat = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function attackFactor(atk, def) {
    const deficit = def / 2 - atk;
    if (deficit <= 393.75) return 0.80;
    return Math.max(0.05, 3150 / (3150 + 2 * deficit));
  }
  function criticalMultiplier(criticalDamage, criticalResist) {
    const gap = criticalDamage - criticalResist;
    if (gap < 0) return Math.max(1.15, 84375 / (28125 - gap) - 1.7);
    return Math.min(4, 4.3 - 3375 / (gap + 1125));
  }
  // 실측 팬 분석 추정식. 공식 피해 계산식과 달리 게임사가 확정 공개한 공식이 아니다.
  // https://note.com/innocentroad/n/ne3855f3b685c
  function estimatedCriticalRate(critical, resistance) {
    if (!(critical > 0) || !(resistance > 0)) return 0;
    const x = critical / resistance;
    return Math.min(.75, Math.max(.05, x >= 1
      ? .30 + .50 * (x - 1) / (x + 2)
      : .30 - .50 * (1 - x) / (2 - x)));
  }
  // chance는 확률 자체를 직접 더하는 스킬용, 스탯 기반 판정과 구별한다.
  function rollCritical({chance, critical, resistance, additiveChance=0}, random=Math.random) {
    const p = chance != null ? chance : estimatedCriticalRate(critical, resistance);
    return random() < Math.min(1, Math.max(0, p + additiveChance));
  }
  // 전투 상태의 적용/해제 공통 규칙. 각 스킬의 면역 종류는 사도 데이터에서 제공한다.
  const POSITIVE_STATUSES = new Set(['atkUp','spdUp','spRegen','regen','mitigate','thorn','tshield']);
  const NEGATIVE_STATUSES = new Set(['down','shock','bleed','atkDown','vuln','silence','taunt','curiosity','surprise']);
  const statusRules = Object.freeze({
    isImmune(target, kind) {
      return !!(target.immunity?.includes(kind) || target.channel?.immunity?.includes(kind));
    },
    apply(target, status) {
      if (this.isImmune(target,status.kind)) return false;
      target.status.push(status); return true;
    },
    canAct(target) { return !target.status.some(x=>x.kind==='down'); },
    canCast(target) { return this.canAct(target) && !target.status.some(x=>x.kind==='silence'); },
    forcedTauntTarget(foes) {
      return foes.find(x=>x.hp>0 && x.status.some(s=>s.kind==='taunt')) || null;
    },
    dispel(target,{polarity='buff',count=1}={}) {
      const whitelist=polarity==='buff'?POSITIVE_STATUSES:polarity==='debuff'?NEGATIVE_STATUSES:null;
      if(!whitelist) throw new RangeError('Unknown dispel polarity');
      let removed=0;
      target.status=target.status.filter(x=>{
        if(removed<count&&whitelist.has(x.kind)){removed++;return false;}
        return true;
      });
      return removed;
    },
  });
  const SUPPORTED_EFFECTS = new Set([
    'dmg','heal','shield','shock','bleed','vuln','down','atkUp','spdUp','atkDown',
    'sp','spDown','thorn','cdr','mitigate','spRegen','channel','barrage','dispel',
    'silence','taunt',
  ]);
  function validateEffect(effect) {
    if (!effect || !SUPPORTED_EFFECTS.has(effect.type))
      throw new RangeError('Unsupported effect: '+(effect&&effect.type));
    return true;
  }
  function breakdown(input) {
    const {atk, def=0, attackType='physical', physicalDef, magicDef, mult=1,
      element=1, dealt=0, taken=0, takenReduction=0, attackScaled=true,
      critical=false, criticalDamage=0, criticalResist=0, finalReduction=0} = input;
    if (attackType !== 'physical' && attackType !== 'magic') throw new RangeError('Unknown attack type');
    const selectedDef = attackType === 'magic' ? (magicDef ?? def) : (physicalDef ?? def);
    const baseDamage = atk * mult;
    const elementFactor = element;
    const cutFactor = attackScaled ? attackFactor(atk,selectedDef) : 1;
    const critFactor = critical ? criticalMultiplier(criticalDamage, criticalResist) : 1;
    const damageVariationFactor = Math.max(.25, 1 + dealt + taken - takenReduction);
    const finalReductionFactor = 1 - Math.min(1, Math.max(0, finalReduction));
    return {
      baseDamage, elementFactor, attackFactor:cutFactor, criticalFactor:critFactor,
      damageVariationFactor, finalReductionFactor, attackType, selectedDefense:selectedDef,
      finalDamage:baseDamage*elementFactor*cutFactor*critFactor*damageVariationFactor*finalReductionFactor,
    };
  }
  function damage(input) { return breakdown(input).finalDamage; }
  return Object.freeze({ attackFactor, criticalMultiplier, estimatedCriticalRate, rollCritical, statusRules, validateEffect, breakdown, damage });
});
