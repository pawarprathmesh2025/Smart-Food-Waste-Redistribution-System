import * as transactionService from "../services/transactionService.js";
import { parseId } from "../utils/response.js";

export const getTransactions = async (req, res) => {
  res.json({ success: true, transactions: await transactionService.listTransactions(req.user) });
};

export const getTransaction = async (req, res) => {
  res.json({ success: true, transaction: await transactionService.getTransaction(parseId(req.params.id, "transaction id"), req.user) });
};
