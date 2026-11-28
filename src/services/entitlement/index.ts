/** Entitlement service: rights, activation codes, VietQR (spec §6.1, §17). */
export * from "./store";
export { activate, makeCode, normCode, MSG as CODE_MSG, type ParsedCode } from "./codes";
export { vietQR, payNote } from "./vietqr";
export { checkOwner } from "./owner";
export { pullEnt } from "./pull";
export { payRef, requestPayment, lastPayment, checkPaid, PAY_MSG, type Payment, type PayStatus } from "./payment";
