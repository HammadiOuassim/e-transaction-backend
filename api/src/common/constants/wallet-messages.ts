/** Message when withdrawal amount is greater than available wallet balance */
export function insufficientWalletBalanceMessage(
  requestedAmount: string,
  availableBalance: string,
): string {
  return `Your credit does not contain the required amount. You are not allowed to withdraw ${requestedAmount}; available balance is ${availableBalance}.`;
}
