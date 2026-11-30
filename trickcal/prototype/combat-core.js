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
  return Object.freeze({ attackFactor, criticalMultiplier, breakdown, damage });
});
