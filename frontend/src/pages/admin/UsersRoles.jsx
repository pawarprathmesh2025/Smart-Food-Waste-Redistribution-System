
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import AdminPageShell from "../../components/admin/AdminPageShell";
import "./UsersRoles.css";

const ROLE_LABEL = { 1: "Admin", 2: "Hotel", 3: "Recipient", 4: "Volunteer" };
const STATUS_LABEL = { ACTIVE: "Active", INACTIVE: "Inactive", SUSPENDED: "Suspended" };

const mapUser = (u) => ({
  id: u.user_id,
  name: `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email,
  email: u.email,
  phone: u.phone || "-",
  role: ROLE_LABEL[u.role_id] || u.role_name,
  status: STATUS_LABEL[u.status] || u.status,
  joined: u.created_at
    ? new Date(u.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "-",
});

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  role: "Volunteer",
  status: "Active",
};

export default function UsersRoles() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    api
      .get("/users")
      .then(({ data }) => setUsers(data.data.map(mapUser)))
      .catch((err) => setMessage(err.message || "Could not load users."));
  }, []);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");

  const stats = {
    total: users.length,
    active: users.filter((u) => u.status === "Active").length,
    pending: users.filter((u) => u.status === "Pending").length,
    admins: users.filter((u) => u.role === "Admin").length,
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase()) ||
        user.role.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" || user.role === filter;

      return matchesSearch && matchesFilter;
    });
  }, [users, search, filter]);

  const openAddModal = () => {
    setEditingUser(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setForm(emptyForm);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // The backend has no "create/edit user" endpoint yet (users register themselves).
    setMessage("Adding or editing users is not available yet. Users create their own accounts on the Register page.");
    closeModal();
    return;
    // eslint-disable-next-line no-unreachable

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setMessage("Please fill in all the fields.");
      return;
    }

    const duplicateEmail = users.some(
      (user) =>
        user.email.toLowerCase() === form.email.trim().toLowerCase() &&
        user.id !== editingUser?.id
    );

    if (duplicateEmail) {
      setMessage("A user with this email already exists.");
      return;
    }

    if (editingUser) {
      setUsers((prev) =>
        prev.map((user) =>
          user.id === editingUser.id
            ? { ...user, ...form, name: form.name.trim(), email: form.email.trim() }
            : user
        )
      );
      setMessage("User details updated successfully.");
    } else {
      const newUser = {
        id: Date.now(),
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        joined: new Date().toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      };

      setUsers((prev) => [newUser, ...prev]);
      setMessage("New user added successfully.");
    }

    closeModal();
  };

  const toggleStatus = async (id) => {
    const target = users.find((u) => u.id === id);
    if (!target) return;
    const next = target.status === "Active" ? "INACTIVE" : "ACTIVE";

    try {
      await api.patch(`/users/${id}/status`, { status: next });
      setUsers((prev) =>
        prev.map((user) => (user.id === id ? { ...user, status: STATUS_LABEL[next] } : user))
      );
      setMessage("User status updated.");
    } catch (err) {
      setMessage(err.message || "Could not update the user status.");
    }
  };

  const deleteUser = () => {
    setMessage("Deleting users is not available yet. Use Deactivate instead.");
  };

  return (
    <AdminPageShell active="/admin/users">
      <div className="ur-page">

        {/* HEADER */}
        <div className="ur-header">
          <div>
            <span className="ur-eyebrow">ADMINISTRATION / USERS</span>
            <h1>Users & Roles</h1>
            <p>Manage platform users, permissions and account access.</p>
          </div>

          <button className="ur-add-btn" onClick={openAddModal}>
            <span>＋</span> Add New User
          </button>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className="ur-message">
            <span>{message}</span>
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {/* STATISTICS */}
        <div className="ur-stats">
          <div className="ur-stat-card">
            <div className="ur-stat-icon orange">♙</div>
            <span>Total Users</span>
            <h2>{stats.total}</h2>
            <small>Registered platform accounts</small>
          </div>

          <div className="ur-stat-card">
            <div className="ur-stat-icon purple">✓</div>
            <span>Active Users</span>
            <h2>{stats.active}</h2>
            <small>Currently active accounts</small>
          </div>

          <div className="ur-stat-card">
            <div className="ur-stat-icon yellow">◷</div>
            <span>Pending Users</span>
            <h2>{stats.pending}</h2>
            <small>Awaiting account review</small>
          </div>

          <div className="ur-stat-card">
            <div className="ur-stat-icon peach">♛</div>
            <span>Administrators</span>
            <h2>{stats.admins}</h2>
            <small>Users with admin access</small>
          </div>
        </div>

        {/* ROLE OVERVIEW */}
        <section className="ur-role-section">
          <div className="ur-section-heading">
            <div>
              <h2>Platform Roles</h2>
              <p>Overview of the different account types.</p>
            </div>
          </div>

          <div className="ur-role-grid">
            <div className="ur-role-card">
              <div className="ur-role-icon admin-icon">♛</div>
              <div>
                <h3>Admin</h3>
                <p>Manage platform operations and users.</p>
                <strong>
                  {users.filter((u) => u.role === "Admin").length} users
                </strong>
              </div>
            </div>

            <div className="ur-role-card">
              <div className="ur-role-icon hotel-icon">⌂</div>
              <div>
                <h3>Hotel</h3>
                <p>Manage food donations and availability.</p>
                <strong>
                  {users.filter((u) => u.role === "Hotel").length} users
                </strong>
              </div>
            </div>

            <div className="ur-role-card">
              <div className="ur-role-icon delivery-icon">⇢</div>
              <div>
                <h3>Delivery</h3>
                <p>Manage and deliver assigned donations.</p>
                <strong>
                  {users.filter((u) => u.role === "Delivery").length} users
                </strong>
              </div>
            </div>

            <div className="ur-role-card">
              <div className="ur-role-icon volunteer-icon">♡</div>
              <div>
                <h3>Volunteer</h3>
                <p>Support food collection and distribution.</p>
                <strong>
                  {users.filter((u) => u.role === "Volunteer").length} users
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* USER TABLE */}
        <section className="ur-panel">
          <div className="ur-panel-heading">
            <div>
              <h2>Registered Users</h2>
              <p>View and manage all registered SharePlate accounts.</p>
            </div>
            <span className="ur-count">{filteredUsers.length} Users</span>
          </div>

          <div className="ur-toolbar">
            <div className="ur-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search name, email or role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")}>×</button>
              )}
            </div>

            <div className="ur-filters">
              {["All", "Admin", "Hotel", "Delivery", "Volunteer"].map(
                (role) => (
                  <button
                    key={role}
                    className={filter === role ? "selected" : ""}
                    onClick={() => setFilter(role)}
                  >
                    {role}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="ur-table-wrap">
            <table className="ur-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Joined Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="ur-user-info">
                          <div className="ur-avatar">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <strong>{user.name}</strong>
                            <small>{user.email}</small>
                          </div>
                        </div>
                      </td>

                      <td>{user.phone}</td>

                      <td>
                        <span className={`ur-role-badge ${user.role.toLowerCase()}`}>
                          {user.role}
                        </span>
                      </td>

                      <td>{user.joined}</td>

                      <td>
                        <span className={`ur-status ${user.status.toLowerCase()}`}>
                          {user.status}
                        </span>
                      </td>

                      <td>
                        <div className="ur-actions">
                          <button
                            className="ur-action view"
                            title="View user"
                            onClick={() => setSelectedUser(user)}
                          >
                            ◉
                          </button>

                          <button
                            className="ur-action edit"
                            title="Edit user"
                            onClick={() => openEditModal(user)}
                          >
                            ✎
                          </button>

                          <button
                            className="ur-action delete"
                            title="Delete user"
                            onClick={() => deleteUser(user.id)}
                          >
                            ×
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="ur-empty">
                      No users found. Try another search or filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="ur-table-footer">
            <span>Showing {filteredUsers.length} of {users.length} users</span>
            <span>SharePlate User Management</span>
          </div>
        </section>

        {/* VIEW USER MODAL */}
        {selectedUser && (
          <div className="ur-overlay" onClick={() => setSelectedUser(null)}>
            <div className="ur-modal" onClick={(e) => e.stopPropagation()}>
              <div className="ur-modal-cover">
                <button
                  className="ur-close"
                  onClick={() => setSelectedUser(null)}
                >
                  ×
                </button>
                <div className="ur-large-avatar">
                  {selectedUser.name.charAt(0).toUpperCase()}
                </div>
              </div>

              <div className="ur-modal-body">
                <span className="ur-eyebrow">USER PROFILE</span>
                <h2>{selectedUser.name}</h2>
                <p className="ur-modal-subtitle">{selectedUser.email}</p>

                <div className="ur-detail-grid">
                  <div>
                    <small>Phone Number</small>
                    <strong>{selectedUser.phone}</strong>
                  </div>
                  <div>
                    <small>Assigned Role</small>
                    <strong>{selectedUser.role}</strong>
                  </div>
                  <div>
                    <small>Account Status</small>
                    <strong>{selectedUser.status}</strong>
                  </div>
                  <div>
                    <small>Joined Date</small>
                    <strong>{selectedUser.joined}</strong>
                  </div>
                </div>

                <div className="ur-modal-actions">
                  <button
                    className="ur-edit-btn"
                    onClick={() => {
                      const user = selectedUser;
                      setSelectedUser(null);
                      openEditModal(user);
                    }}
                  >
                    Edit User
                  </button>
                  <button
                    className="ur-cancel-btn"
                    onClick={() => setSelectedUser(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ADD / EDIT MODAL */}
        {showModal && (
          <div className="ur-overlay" onClick={closeModal}>
            <form
              className="ur-modal ur-form-modal"
              onSubmit={handleSubmit}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ur-form-heading">
                <div>
                  <span className="ur-eyebrow">USER MANAGEMENT</span>
                  <h2>{editingUser ? "Edit User" : "Add New User"}</h2>
                  <p>Enter the account information below.</p>
                </div>
                <button type="button" className="ur-close" onClick={closeModal}>
                  ×
                </button>
              </div>

              <div className="ur-form-grid">
                <label>
                  Full Name
                  <input
                    type="text"
                    placeholder="Enter full name"
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Email Address
                  <input
                    type="email"
                    placeholder="Enter email address"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    type="tel"
                    placeholder="Enter phone number"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Assign Role
                  <select
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value })
                    }
                  >
                    <option>Admin</option>
                    <option>Hotel</option>
                    <option>Delivery</option>
                    <option>Volunteer</option>
                  </select>
                </label>

                <label className="ur-full-field">
                  Account Status
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    <option>Active</option>
                    <option>Pending</option>
                    <option>Inactive</option>
                  </select>
                </label>
              </div>

              <div className="ur-form-actions">
                <button type="button" className="ur-cancel-btn" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="ur-save-btn">
                  {editingUser ? "Save Changes" : "Add User"}
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </AdminPageShell>
  );
}
