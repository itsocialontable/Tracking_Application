import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  createEmployee,
  deleteEmployee,
  listEmployees,
  resendCredentials,
  updateEmployee,
} from "../api/admin.js";
import { apiErrorMessage } from "../api/client.js";
import { useToast } from "../components/Toast.jsx";
import Modal from "../components/Modal.jsx";
import { ActiveBadge } from "../components/StatusBadge.jsx";

const emptyCreateForm = { name: "", email: "", password: "", department: "" };

// Password field with a show/hide eye toggle. Also used to stop the
// browser from auto-filling a previously-saved login into these forms
// (see autoComplete usage below) — it's a *new* employee's credentials,
// not the admin's own saved login.
function PasswordField({ id, name, value, onChange, placeholder, minLength, required, autoFocus }) {
  const [visible, setVisible] = useState(false);
  // Chrome frequently ignores autocomplete="off" on password inputs and
  // fills them from saved logins anyway. Starting the field as readOnly
  // (removed the instant it's focused) stops Chrome's autofill from
  // triggering, while still letting the person type normally.
  const [locked, setLocked] = useState(true);
  return (
    <div className="password-field">
      <input
        id={id}
        name={name || "emp-temp-pass"}
        type={visible ? "text" : "password"}
        required={required}
        minLength={minLength}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="new-password"
        readOnly={locked}
        onFocus={() => setLocked(false)}
        autoFocus={autoFocus}
      />
      <button
        type="button"
        className="password-field__toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        tabIndex={-1}
      >
        {visible ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-6.06M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.7 21.7 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
            <path d="M1 1l22 22" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default function Users() {
  const { push } = useToast();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null); // employee object or null
  const [resendTarget, setResendTarget] = useState(null); // employee object or null
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await listEmployees();
      setEmployees(data);
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't load employees."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) =>
      [e.name, e.email, e.department].filter(Boolean).some((v) => v.toLowerCase().includes(q))
    );
  }, [employees, search]);

  return (
    <div>
      <div className="page-head">
        <div>
          <span className="page-head__eyebrow">Team</span>
          <h1>Employees</h1>
          <p className="page-head__sub">Create accounts, update details, or remove access. Credentials are emailed automatically.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + Add employee
        </button>
      </div>

      {error && <div className="error-banner" style={{ marginBottom: 20 }}>{error}</div>}

      <div className="panel">
        <div className="panel__head">
          <h3>{filtered.length} {filtered.length === 1 ? "employee" : "employees"}</h3>
          <input
            className="search-input"
            placeholder="Search by name, email, department…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="loading-row">Loading employees…</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <h4>{employees.length === 0 ? "No employees yet" : "No matches"}</h4>
            <p>{employees.length === 0 ? "Add your first employee to get started." : "Try a different search term."}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp) => {
                  const id = emp.id ?? emp._id;
                  return (
                    <tr key={id} className="clickable">
                      <td onClick={() => (window.location.href = `/users/${id}`)}>
                        <div className="cell-name">{emp.name}</div>
                        <div className="cell-sub">{emp.email}</div>
                      </td>
                      <td>{emp.department || "—"}</td>
                      <td>
                        <ActiveBadge isActive={emp.isActive !== false} />
                      </td>
                      <td>
                        <div className="row-actions">
                          <Link to={`/users/${id}`} className="btn btn-ghost btn-sm">
                            View
                          </Link>
                          <button className="btn btn-ghost btn-sm" onClick={() => setEditing(emp)}>
                            Edit
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => setResendTarget(emp)}>
                            Resend
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(emp)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <CreateEmployeeModal
          onClose={() => setShowCreate(false)}
          onCreated={(emp) => {
            setShowCreate(false);
            push(`${emp?.name || "Employee"} created — credentials emailed.`);
            // Refetch from the server instead of trusting the create response's
            // shape — guarantees the new row (with its real id) shows up even
            // if the backend wraps/names the created object differently.
            load();
          }}
        />
      )}

      {editing && (
        <EditEmployeeModal
          employee={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setEmployees((prev) =>
              prev.map((e) => ((e.id ?? e._id) === (editing.id ?? editing._id) ? { ...e, ...updated } : e))
            );
            setEditing(null);
            push("Employee updated.");
          }}
        />
      )}

      {resendTarget && (
        <ResendCredentialsModal
          employee={resendTarget}
          onClose={() => setResendTarget(null)}
          onSent={() => {
            setResendTarget(null);
            push(`New credentials emailed to ${resendTarget.name}.`);
          }}
        />
      )}

      {deleteTarget && (
        <Modal title="Delete employee" onClose={() => setDeleteTarget(null)}>
          <p style={{ fontSize: 13.5, color: "var(--ink-700)" }}>
            This permanently removes <strong>{deleteTarget.name}</strong>'s account and login access. This can't be undone.
          </p>
          <div className="modal-card__actions">
            <button className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button
              className="btn btn-danger"
              onClick={async () => {
                try {
                  const id = deleteTarget.id ?? deleteTarget._id;
                  await deleteEmployee(id);
                  setEmployees((prev) => prev.filter((e) => (e.id ?? e._id) !== id));
                  push(`${deleteTarget.name} was deleted.`);
                } catch (err) {
                  push(apiErrorMessage(err, "Couldn't delete employee."), "error");
                } finally {
                  setDeleteTarget(null);
                }
              }}
            >
              Delete employee
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function CreateEmployeeModal({ onClose, onCreated }) {
  const [form, setForm] = useState(emptyCreateForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [emailLocked, setEmailLocked] = useState(true);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const created = await createEmployee(form);
      onCreated(created || form);
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't create employee."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Add employee" onClose={onClose}>
      <form onSubmit={handleSubmit} autoComplete="off" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {error && <div className="error-banner">{error}</div>}
        <div className="field">
          <label>Full name</label>
          <input required autoComplete="off" name="emp-full-name" value={form.name} onChange={update("name")} placeholder="Aditi Sharma" />
        </div>
        <div className="field">
          <label>Email</label>
          <input
            type="email"
            required
            autoComplete="off"
            name="emp-contact-email"
            value={form.email}
            onChange={update("email")}
            placeholder="aditi@company.com"
            readOnly={emailLocked}
            onFocus={() => setEmailLocked(false)}
          />
        </div>
        <div className="field">
          <label>Temporary password</label>
          <PasswordField
            name="emp-temp-pass"
            value={form.password}
            onChange={update("password")}
            placeholder="At least 6 characters"
            minLength={6}
            required
          />
          <span className="field-hint">Emailed to the employee automatically.</span>
        </div>
        <div className="field">
          <label>Department</label>
          <input value={form.department} onChange={update("department")} placeholder="Engineering" />
        </div>
        <div className="modal-card__actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Creating…" : "Create employee"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EditEmployeeModal({ employee, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: employee.name || "",
    department: employee.department || "",
    isActive: employee.isActive !== false,
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const patch = { name: form.name, department: form.department, isActive: form.isActive };
      if (form.password) patch.password = form.password;
      const id = employee.id ?? employee._id;
      const updated = await updateEmployee(id, patch);
      onSaved(updated || patch);
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't update employee."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Edit ${employee.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {error && <div className="error-banner">{error}</div>}
        <div className="field">
          <label>Full name</label>
          <input required value={form.name} onChange={update("name")} />
        </div>
        <div className="field">
          <label>Department</label>
          <input value={form.department} onChange={update("department")} />
        </div>
        <div className="field">
          <label>New password (optional)</label>
          <PasswordField
            value={form.password}
            onChange={update("password")}
            placeholder="Leave blank to keep current"
          />
        </div>
        <div className="field">
          <label>Account status</label>
          <select
            value={form.isActive ? "active" : "disabled"}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.value === "active" }))}
          >
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
        <div className="modal-card__actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ResendCredentialsModal({ employee, onClose, onSent }) {
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const id = employee.id ?? employee._id;
      await resendCredentials(id, newPassword);
      onSent();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't resend credentials."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Resend credentials to ${employee.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {error && <div className="error-banner">{error}</div>}
        <div className="field">
          <label>New password</label>
          <PasswordField
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Set a new temporary password"
            minLength={6}
            required
          />
          <span className="field-hint">This resets their password and emails it to them.</span>
        </div>
        <div className="modal-card__actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Sending…" : "Resend credentials"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
