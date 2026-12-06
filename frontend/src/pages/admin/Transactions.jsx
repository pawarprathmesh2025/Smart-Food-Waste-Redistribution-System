
import { useMemo, useState } from "react";
import AdminPageShell from "../../components/admin/AdminPageShell";
import "./Transactions.css";

const initialTransactions = [
  {
    id: "TRX-2026-001",
    donor: "Green Leaf Restaurant",
    recipient: "Hope Community Kitchen",
    type: "Food Donation",
    amount: 2500,
    date: "2026-11-24",
    payment: "Online",
    status: "Completed",
    reference: "SP10293841",
  },
  {
    id: "TRX-2026-002",
    donor: "Sunrise Bakery",
    recipient: "Helping Hands NGO",
    type: "Food Donation",
    amount: 1800,
    date: "2026-11-23",
    payment: "UPI",
    status: "Pending",
    reference: "SP10293842",
  },
  {
    id: "TRX-2026-003",
    donor: "Hotel Sunshine",
    recipient: "Care Foundation",
    type: "Food Donation",
    amount: 3200,
    date: "2026-11-22",
    payment: "Bank Transfer",
    status: "Completed",
    reference: "SP10293843",
  },
  {
    id: "TRX-2026-004",
    donor: "City Cafe",
    recipient: "Sunshine Shelter",
    type: "Food Donation",
    amount: 1200,
    date: "2026-11-21",
    payment: "UPI",
    status: "Failed",
    reference: "SP10293844",
  },
  {
    id: "TRX-2026-005",
    donor: "Food Corner",
    recipient: "Hope Community Kitchen",
    type: "Food Donation",
    amount: 2100,
    date: "2026-11-20",
    payment: "Online",
    status: "Completed",
    reference: "SP10293845",
  },
  {
    id: "TRX-2026-006",
    donor: "Daily Fresh Bakery",
    recipient: "Helping Hands NGO",
    type: "Food Donation",
    amount: 1500,
    date: "2026-11-19",
    payment: "Bank Transfer",
    status: "Pending",
    reference: "SP10293846",
  },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export default function Transactions() {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTransaction, setNewTransaction] = useState({
    donor: "",
    recipient: "",
    amount: "",
    payment: "UPI",
    status: "Pending",
  });

  const completedAmount = transactions
    .filter((item) => item.status === "Completed")
    .reduce((sum, item) => sum + item.amount, 0);

  const pendingAmount = transactions
    .filter((item) => item.status === "Pending")
    .reduce((sum, item) => sum + item.amount, 0);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const searchMatch = [
        item.id,
        item.donor,
        item.recipient,
        item.reference,
        item.payment,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const filterMatch = filter === "All" || item.status === filter;

      return searchMatch && filterMatch;
    });
  }, [transactions, search, filter]);

  const updateStatus = (id, status) => {
    setTransactions((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    );

    setSelectedTransaction((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const handleAddTransaction = (event) => {
    event.preventDefault();

    if (
      !newTransaction.donor.trim() ||
      !newTransaction.recipient.trim() ||
      !newTransaction.amount ||
      Number(newTransaction.amount) <= 0
    ) {
      return;
    }

    const transaction = {
      id: `TRX-${Date.now().toString().slice(-8)}`,
      donor: newTransaction.donor.trim(),
      recipient: newTransaction.recipient.trim(),
      type: "Food Donation",
      amount: Number(newTransaction.amount),
      date: new Date().toISOString().slice(0, 10),
      payment: newTransaction.payment,
      status: newTransaction.status,
      reference: `SP${Date.now().toString().slice(-8)}`,
    };

    setTransactions((previous) => [transaction, ...previous]);
    setNewTransaction({
      donor: "",
      recipient: "",
      amount: "",
      payment: "UPI",
      status: "Pending",
    });
    setShowAddModal(false);
  };

  const exportCSV = () => {
    const headers = [
      "Transaction ID",
      "Donor",
      "Recipient",
      "Type",
      "Amount",
      "Date",
      "Payment Method",
      "Status",
      "Reference",
    ];

    const rows = filteredTransactions.map((item) => [
      item.id,
      item.donor,
      item.recipient,
      item.type,
      item.amount,
      item.date,
      item.payment,
      item.status,
      item.reference,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "shareplate-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminPageShell active="/admin/transactions">
      <div className="tx-page">
        <div className="tx-heading">
          <div>
            <span className="tx-eyebrow">FINANCIAL OVERVIEW</span>
            <h1>Transactions</h1>
            <p>Monitor donation transactions and payment activities.</p>
          </div>

          <div className="tx-heading-actions">
            <button className="tx-export-btn" onClick={exportCSV}>
              <span>↓</span> Export CSV
            </button>
            <button
              className="tx-add-btn"
              onClick={() => setShowAddModal(true)}
            >
              + Add Transaction
            </button>
          </div>
        </div>

        <div className="tx-stats">
          <div className="tx-stat-card">
            <div className="tx-stat-top">
              <span>Total Transactions</span>
              <span className="tx-stat-icon purple">▤</span>
            </div>
            <h2>{transactions.length}</h2>
            <p>All recorded transactions</p>
          </div>

          <div className="tx-stat-card">
            <div className="tx-stat-top">
              <span>Completed Amount</span>
              <span className="tx-stat-icon orange">₹</span>
            </div>
            <h2>{formatCurrency(completedAmount)}</h2>
            <p>Successfully completed</p>
          </div>

          <div className="tx-stat-card">
            <div className="tx-stat-top">
              <span>Pending Amount</span>
              <span className="tx-stat-icon peach">◷</span>
            </div>
            <h2>{formatCurrency(pendingAmount)}</h2>
            <p>Awaiting confirmation</p>
          </div>

          <div className="tx-stat-card">
            <div className="tx-stat-top">
              <span>Failed Transactions</span>
              <span className="tx-stat-icon rose">!</span>
            </div>
            <h2>
              {transactions.filter((item) => item.status === "Failed").length}
            </h2>
            <p>Require attention</p>
          </div>
        </div>

        <section className="tx-panel">
          <div className="tx-panel-heading">
            <div>
              <h2>Transaction History</h2>
              <p>View and manage all donation transactions.</p>
            </div>
            <span className="tx-record-count">
              {filteredTransactions.length} Records
            </span>
          </div>

          <div className="tx-toolbar">
            <div className="tx-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search ID, donor, recipient..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="tx-filters">
              {["All", "Completed", "Pending", "Failed"].map((status) => (
                <button
                  key={status}
                  className={filter === status ? "active" : ""}
                  onClick={() => setFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="tx-table-wrapper">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Donor</th>
                  <th>Recipient</th>
                  <th>Amount</th>
                  <th>Payment Method</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong className="tx-id">{item.id}</strong>
                    </td>
                    <td>{item.donor}</td>
                    <td>{item.recipient}</td>
                    <td className="tx-amount">
                      {formatCurrency(item.amount)}
                    </td>
                    <td>
                      <span className="tx-payment">{item.payment}</span>
                    </td>
                    <td>
                      {new Date(`${item.date}T00:00:00`).toLocaleDateString(
                        "en-IN",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </td>
                    <td>
                      <span
                        className={`tx-status tx-status--${item.status.toLowerCase()}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="tx-view-btn"
                        onClick={() => setSelectedTransaction(item)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredTransactions.length === 0 && (
              <div className="tx-empty">
                <span>⌕</span>
                <h3>No transactions found</h3>
                <p>Try changing your search or status filter.</p>
              </div>
            )}
          </div>
        </section>

        {selectedTransaction && (
          <div
            className="tx-modal-overlay"
            onClick={() => setSelectedTransaction(null)}
          >
            <div
              className="tx-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="tx-modal-heading">
                <div>
                  <span className="tx-eyebrow">TRANSACTION DETAILS</span>
                  <h2>{selectedTransaction.id}</h2>
                </div>
                <button
                  className="tx-close"
                  onClick={() => setSelectedTransaction(null)}
                >
                  ×
                </button>
              </div>

              <div className="tx-detail-amount">
                <span>Transaction Amount</span>
                <h2>{formatCurrency(selectedTransaction.amount)}</h2>
                <span
                  className={`tx-status tx-status--${selectedTransaction.status.toLowerCase()}`}
                >
                  {selectedTransaction.status}
                </span>
              </div>

              <div className="tx-detail-grid">
                <div>
                  <span>Donor</span>
                  <strong>{selectedTransaction.donor}</strong>
                </div>
                <div>
                  <span>Recipient</span>
                  <strong>{selectedTransaction.recipient}</strong>
                </div>
                <div>
                  <span>Transaction Type</span>
                  <strong>{selectedTransaction.type}</strong>
                </div>
                <div>
                  <span>Payment Method</span>
                  <strong>{selectedTransaction.payment}</strong>
                </div>
                <div>
                  <span>Date</span>
                  <strong>{selectedTransaction.date}</strong>
                </div>
                <div>
                  <span>Reference Number</span>
                  <strong>{selectedTransaction.reference}</strong>
                </div>
              </div>

              <div className="tx-update-status">
                <label htmlFor="tx-status-select">Update Transaction Status</label>
                <select
                  id="tx-status-select"
                  value={selectedTransaction.status}
                  onChange={(event) =>
                    updateStatus(selectedTransaction.id, event.target.value)
                  }
                >
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>

              <button
                className="tx-modal-done"
                onClick={() => setSelectedTransaction(null)}
              >
                Done
              </button>
            </div>
          </div>
        )}

        {showAddModal && (
          <div
            className="tx-modal-overlay"
            onClick={() => setShowAddModal(false)}
          >
            <form
              className="tx-modal tx-add-modal"
              onSubmit={handleAddTransaction}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="tx-modal-heading">
                <div>
                  <span className="tx-eyebrow">NEW RECORD</span>
                  <h2>Add Transaction</h2>
                </div>
                <button
                  type="button"
                  className="tx-close"
                  onClick={() => setShowAddModal(false)}
                >
                  ×
                </button>
              </div>

              <label>Donor Name</label>
              <input
                required
                value={newTransaction.donor}
                onChange={(event) =>
                  setNewTransaction({
                    ...newTransaction,
                    donor: event.target.value,
                  })
                }
                placeholder="Enter donor name"
              />

              <label>Recipient Name</label>
              <input
                required
                value={newTransaction.recipient}
                onChange={(event) =>
                  setNewTransaction({
                    ...newTransaction,
                    recipient: event.target.value,
                  })
                }
                placeholder="Enter recipient name"
              />

              <label>Amount (₹)</label>
              <input
                required
                type="number"
                min="1"
                value={newTransaction.amount}
                onChange={(event) =>
                  setNewTransaction({
                    ...newTransaction,
                    amount: event.target.value,
                  })
                }
                placeholder="Enter amount"
              />

              <label>Payment Method</label>
              <select
                value={newTransaction.payment}
                onChange={(event) =>
                  setNewTransaction({
                    ...newTransaction,
                    payment: event.target.value,
                  })
                }
              >
                <option>UPI</option>
                <option>Online</option>
                <option>Bank Transfer</option>
                <option>Cash</option>
              </select>

              <label>Status</label>
              <select
                value={newTransaction.status}
                onChange={(event) =>
                  setNewTransaction({
                    ...newTransaction,
                    status: event.target.value,
                  })
                }
              >
                <option>Pending</option>
                <option>Completed</option>
                <option>Failed</option>
              </select>

              <div className="tx-modal-actions">
                <button
                  type="button"
                  className="tx-cancel-btn"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="tx-modal-done">
                  Save Transaction
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminPageShell>
  );
}
