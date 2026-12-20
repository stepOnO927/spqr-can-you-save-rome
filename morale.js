// A penalty stops at its own floor. A unit already below it cannot rally from a loss.
export function moraleAfterLoss(current,loss,floor){
 return Math.min(current,Math.max(floor,current-loss));
}

export const DESERTION_MONTH=3;
export const DESERTION_PERCENT=2;

export function arrearsNotice(zh,months=0){
 if(!Number.isSafeInteger(months)||months<0)months=0;
 const warning=zh
  ?` 国库在 −100 且经常收支为负已连续 ${months} 个月。从第 ${DESERTION_MONTH} 个月起，每支陆军每月有 ${DESERTION_PERCENT}% 的士兵逃离（向下取整）。国库回升或收支平衡即可停止。`
  :` Consecutive months at −100 with a recurring deficit: ${months}. From month ${DESERTION_MONTH}, ${DESERTION_PERCENT}% of each army deserts monthly (rounded down). Raise the treasury above −100 or balance the budget to stop desertions.`;

 return (zh
  ?'国库已低于零。若本月海军结算后仍负债，国家稳定度另减 3，陆军即使补给充足也会损失最多 4 点士气。欠饷扣分止于 20，已低于 20 的部队保持原值。'
  :'Treasury is already below zero. If debt remains after naval settlement this month, national stability falls by 3 and armies lose up to 4 morale even with full supply. This penalty stops at 20. Lower morale stays unchanged.')+warning;
}
