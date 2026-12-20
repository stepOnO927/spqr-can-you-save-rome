// A penalty stops at its own floor. A unit already below it cannot rally from a loss.
export function moraleAfterLoss(current,loss,floor){
 return Math.min(current,Math.max(floor,current-loss));
}

export function arrearsNotice(zh){
 return zh
  ?'国库已低于零。若本月海军结算后仍负债，国家稳定度另减 3，陆军即使补给充足也会损失最多 4 点士气。欠饷扣分止于 20，已低于 20 的部队保持原值。'
  :'Treasury is already below zero. If debt remains after naval settlement this month, national stability falls by 3 and armies lose up to 4 morale even with full supply. This penalty stops at 20. Lower morale stays unchanged.';
}
