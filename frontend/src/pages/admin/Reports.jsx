import React, { useState } from "react";
import AdminPageShell from "../../components/admin/AdminPageShell";
import "./Reports.css";

export default function Reports() {
  const [period, setPeriod] = useState("This Month");

  const reportData = [
    { month: "Jan", donations: 35, meals: 120 },
    { month: "Feb", donations: 48, meals: 160 },
    { month: "Mar", donations: 42, meals: 145 },
    { month: "Apr", donations: 65, meals: 210 },
    { month: "May", donations: 58, meals: 190 },
    { month: "Jun", donations: 78, meals: 260 },
  ];

  const recentReports = [
    { id: "#RP001", name: "Monthly Food Donation", date: "20 Nov 2026", category: "Donation", status: "Completed" },
    { id: "#RP002", name: "Delivery Performance", date: "18 Nov 2026", category: "Delivery", status: "Completed" },
    { id: "#RP003", name: "Food Waste Analysis", date: "15 Nov 2026", category: "AI Insights", status: "Completed" },
    { id: "#RP004", name: "Volunteer Activity", date: "12 Nov 2026", category: "Volunteer", status: "Completed" },
  ];

  const downloadReport = () => {
    const headers = ["Report ID", "Report Name", "Date", "Category", "Status"];
    const rows = recentReports.map((report) => [report.id, report.name, report.date, report.category, report.status]);
    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "SharePlate-Reports.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const maxDonations = Math.max(...reportData.map((item) => item.donations));

  return (
    <AdminPageShell active="/admin/reports">
      <main className="reports-main">
        {/* PAGE TITLE */}
        <section className="reports-heading">

          <div>
            <span className="reports-eyebrow">
              SMART FOOD REDISTRIBUTION
            </span>

            <h1>Reports & Analytics</h1>

            <p>
              Track donations, deliveries and food redistribution
              performance across SharePlate.
            </p>
          </div>

          <button
            className="reports-download-btn"
            onClick={downloadReport}
          >
            ↓ Download Report
          </button>

        </section>

        {/* FILTERS */}
        <section className="reports-filter">

          <div>
            <label htmlFor="report-period">Report Period</label>

            <select
              id="report-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option>This Month</option>
              <option>Last Month</option>
              <option>Last 3 Months</option>
              <option>This Year</option>
            </select>
          </div>

          <span className="reports-updated">
            Last updated: 20 November 2026
          </span>

        </section>

        {/* SUMMARY CARDS */}
        <section className="reports-stats">

          <div className="reports-stat-card orange-card">
            <div className="reports-stat-top">
              <span className="reports-stat-icon">♧</span>
              <span className="reports-stat-note">Food donations</span>
            </div>

            <h2>230</h2>
            <p>Total Food Listings</p>
            <span className="reports-stat-growth">↑ 12.5% from last month</span>
          </div>

          <div className="reports-stat-card pink-card">
            <div className="reports-stat-top">
              <span className="reports-stat-icon">♡</span>
              <span className="reports-stat-note">Food distributed</span>
            </div>

            <h2>8,450</h2>
            <p>Meals Redistributed</p>
            <span className="reports-stat-growth">↑ 18.2% from last month</span>
          </div>

          <div className="reports-stat-card green-card">
            <div className="reports-stat-top">
              <span className="reports-stat-icon">✓</span>
              <span className="reports-stat-note">Successful deliveries</span>
            </div>

            <h2>186</h2>
            <p>Completed Deliveries</p>
            <span className="reports-stat-growth">↑ 8.4% from last month</span>
          </div>

          <div className="reports-stat-card purple-card">
            <div className="reports-stat-top">
              <span className="reports-stat-icon">♙</span>
              <span className="reports-stat-note">Active volunteers</span>
            </div>

            <h2>42</h2>
            <p>Active Volunteers</p>
            <span className="reports-stat-growth">↑ 6.3% from last month</span>
          </div>

        </section>

        {/* CHARTS */}
        <section className="reports-chart-grid">

          {/* DONATION CHART */}
          <div className="reports-panel donation-chart">

            <div className="reports-panel-heading">
              <div>
                <h3>Food Donation Overview</h3>
                <p>Monthly food listing statistics</p>
              </div>

              <span className="reports-badge">2026</span>
            </div>

            <div className="reports-chart-area">

              <div className="reports-y-labels">
                <span>80</span>
                <span>60</span>
                <span>40</span>
                <span>20</span>
                <span>0</span>
              </div>

              <div className="reports-bars">
                {reportData.map((item) => (
                  <div className="reports-bar-column" key={item.month}>

                    <div className="reports-bar-track">
                      <div
                        className="reports-bar"
                        style={{
                          height: `${(item.donations / maxDonations) * 100}%`,
                        }}
                        title={`${item.donations} donations`}
                      />
                    </div>

                    <strong>{item.donations}</strong>
                    <span>{item.month}</span>

                  </div>
                ))}
              </div>

            </div>

            <div className="reports-chart-legend">
              <span className="legend-orange"></span>
              Food Donations
            </div>

          </div>

          {/* REDISTRIBUTION SUMMARY */}
          <div className="reports-panel redistribution-panel">

            <div className="reports-panel-heading">
              <div>
                <h3>Redistribution Summary</h3>
                <p>Food distribution performance</p>
              </div>

              <span className="reports-summary-icon">♡</span>
            </div>

            <div className="redistribution-highlight">
              <h2>92%</h2>
              <p>Successful Food Redistribution</p>
            </div>

            <div className="reports-progress-item">
              <div>
                <span>Delivered</span>
                <strong>92%</strong>
              </div>
              <div className="reports-progress-track">
                <div className="progress-delivered"></div>
              </div>
            </div>

            <div className="reports-progress-item">
              <div>
                <span>Pending</span>
                <strong>6%</strong>
              </div>
              <div className="reports-progress-track">
                <div className="progress-pending"></div>
              </div>
            </div>

            <div className="reports-progress-item">
              <div>
                <span>Cancelled</span>
                <strong>2%</strong>
              </div>
              <div className="reports-progress-track">
                <div className="progress-cancelled"></div>
              </div>
            </div>

            <div className="reports-total-meals">
              <div>
                <h3>8,450</h3>
                <p>Meals distributed</p>
              </div>

              <div>
                <h3>186</h3>
                <p>Successful deliveries</p>
              </div>
            </div>

          </div>

        </section>

        {/* LOWER SECTION */}
        <section className="reports-bottom-grid">

          {/* RECENT REPORTS */}
          <div className="reports-panel recent-reports">

            <div className="reports-panel-heading">
              <div>
                <h3>Recent Reports</h3>
                <p>Overview of generated reports</p>
              </div>

              <span className="reports-badge">4 Reports</span>
            </div>

            <div className="reports-table-wrapper">
              <table className="reports-table">

                <thead>
                  <tr>
                    <th>Report Name</th>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentReports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <strong>{report.name}</strong>
                        <small>{report.id}</small>
                      </td>

                      <td>{report.date}</td>

                      <td>{report.category}</td>

                      <td>
                        <span className="report-status">
                          {report.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>

            <button
              className="reports-text-btn"
              onClick={downloadReport}
            >
              Download all reports →
            </button>

          </div>

          {/* AI INSIGHTS */}
          <div className="reports-panel reports-ai-panel">

            <div className="reports-panel-heading">
              <div>
                <h3>AI Insights & Alerts</h3>
                <p>Smart analysis of food redistribution</p>
              </div>

              <span className="ai-star">✦</span>
            </div>

            <div className="reports-insight">
              <span className="insight-icon orange-insight">✦</span>
              <div>
                <h4>Donation Growth</h4>
                <p>Food donations increased by 12.5% this month.</p>
              </div>
            </div>

            <div className="reports-insight">
              <span className="insight-icon green-insight">✓</span>
              <div>
                <h4>Delivery Performance</h4>
                <p>92% of food pickup requests were successfully delivered.</p>
              </div>
            </div>

            <div className="reports-insight">
              <span className="insight-icon pink-insight">♡</span>
              <div>
                <h4>Food Waste Reduction</h4>
                <p>8,450 meals were redistributed instead of going to waste.</p>
              </div>
            </div>

            <p className="reports-ai-footer">
              Insights shown here are illustrative sample data.
            </p>

          </div>

        </section>

        {/* FOOTER */}
        <footer className="reports-footer">
          SharePlate © 2026 | Good Food, Better Tomorrow
        </footer>

      </main>
    </AdminPageShell>
  );
}
