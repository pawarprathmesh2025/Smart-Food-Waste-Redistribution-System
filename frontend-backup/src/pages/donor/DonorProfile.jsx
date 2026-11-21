import { useCallback, useEffect, useState } from "react";
import { getDonorProfile, updateDonorProfile } from "../../services/donorService";
import Field from "../../components/common/Field";
import { inputProps } from "../../utils/helpers";

const EDITABLE = [
  "organizationName", "donorType", "firstName", "lastName",
  "phone", "address", "area", "city", "state", "pincode",
];

const DONOR_TYPES = [
  { value: "RESTAURANT", label: "Restaurant" },
  { value: "HOTEL", label: "Hotel" },
  { value: "HOSTEL", label: "Hostel" },
  { value: "CANTEEN", label: "Canteen" },
  { value: "EVENT", label: "Event" },
  { value: "OTHER", label: "Other" },
];

function validate(v) {
  const e = {};
  if (!v.organizationName.trim()) e.organizationName = "Enter the organization name.";
  if (!v.firstName.trim()) e.firstName = "Enter the first name.";
  if (!v.lastName.trim()) e.lastName = "Enter the last name.";
  if (v.phone && !/^[0-9+\-\s]{7,15}$/.test(v.phone.trim())) e.phone = "Enter a valid phone number, 7 to 15 digits.";
  if (!v.address.trim()) e.address = "Enter the address.";
  if (!v.city.trim()) e.city = "Enter the city.";
  if (!v.state.trim()) e.state = "Enter the state.";
  if (v.pincode && !/^[0-9]{4,10}$/.test(v.pincode.trim())) e.pincode = "Enter a valid pincode, 4 to 10 digits.";
  return e;
}

function verificationClass(status) {
  if (status === "VERIFIED") return "badge--completed";
  if (status === "REJECTED") return "badge--failed";
  return "badge--pending";
}

export default function DonorProfile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getDonorProfile();
      setProfile(data);
      setForm(Object.fromEntries(EDITABLE.map((key) => [key, data[key] ?? ""])));
    } catch (err) {
      setLoadError(err.message || "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (name) => (e) => {
    setSaved(false);
    setForm((f) => ({ ...f, [name]: e.target.value }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setSaveError("");
    setSaved(false);
    try {
      setProfile(await updateDonorProfile(form));
      setSaved(true);
    } catch (err) {
      setSaveError(err.message || "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="state" role="status">Loading your profile...</p>;

  if (loadError) {
    return (
      <div className="state state--error" role="alert">
        <p>{loadError}</p>
        <button type="button" className="btn btn--ghost" onClick={load}>Try again</button>
      </div>
    );
  }

  return (
    <>
      <header>
        <h1 className="dash-title">Profile</h1>
        <p className="muted">Your organization and contact details.</p>
      </header>

      <form className="form-layout" onSubmit={handleSubmit} noValidate>
        <div className="form-main">
          <section className="panel">
            <h2 style={{ marginBottom: 16 }}>Organization</h2>
            <div className="form-grid">
              <Field id="organizationName" label="Organization name" error={errors.organizationName}>
                <input type="text" {...inputProps("organizationName", errors.organizationName)}
                  value={form.organizationName} onChange={setField("organizationName")} />
              </Field>
              <Field id="donorType" label="Type">
                <select {...inputProps("donorType")} value={form.donorType} onChange={setField("donorType")}>
                  {DONOR_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
            </div>
          </section>

          <section className="panel">
            <h2 style={{ marginBottom: 16 }}>Contact person</h2>
            <div className="form-grid">
              <Field id="firstName" label="First name" error={errors.firstName}>
                <input type="text" {...inputProps("firstName", errors.firstName)}
                  value={form.firstName} onChange={setField("firstName")} />
              </Field>
              <Field id="lastName" label="Last name" error={errors.lastName}>
                <input type="text" {...inputProps("lastName", errors.lastName)}
                  value={form.lastName} onChange={setField("lastName")} />
              </Field>
              <Field id="phone" label="Phone" error={errors.phone}>
                <input type="tel" {...inputProps("phone", errors.phone)}
                  value={form.phone} onChange={setField("phone")} />
              </Field>
            </div>
          </section>

          <section className="panel">
            <h2 style={{ marginBottom: 16 }}>Pickup address</h2>
            <div className="form-grid">
              <Field id="address" label="Address" error={errors.address}>
                <input type="text" {...inputProps("address", errors.address)}
                  value={form.address} onChange={setField("address")} />
              </Field>
              <Field id="area" label="Area">
                <input type="text" {...inputProps("area")} value={form.area} onChange={setField("area")} />
              </Field>
              <Field id="city" label="City" error={errors.city}>
                <input type="text" {...inputProps("city", errors.city)}
                  value={form.city} onChange={setField("city")} />
              </Field>
              <Field id="state" label="State" error={errors.state}>
                <input type="text" {...inputProps("state", errors.state)}
                  value={form.state} onChange={setField("state")} />
              </Field>
              <Field id="pincode" label="Pincode" error={errors.pincode}>
                <input type="text" inputMode="numeric" {...inputProps("pincode", errors.pincode)}
                  value={form.pincode} onChange={setField("pincode")} />
              </Field>
            </div>
          </section>

          {saveError && <p className="alert" role="alert">{saveError}</p>}
          {saved && <p className="notice" role="status">Your profile has been saved.</p>}

          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>

        <aside className="form-aside">
          <section className="panel panel--soft">
            <h2 style={{ marginBottom: 12 }}>Account</h2>
            <dl className="facts">
              <div>
                <dt>Login email</dt>
                <dd>{profile.email}</dd>
              </div>
              <div>
                <dt>Registered on</dt>
                <dd>{new Date(profile.registrationDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</dd>
              </div>
              <div>
                <dt>Verification</dt>
                <dd><span className={`badge ${verificationClass(profile.verificationStatus)}`}>{profile.verificationStatus}</span></dd>
              </div>
            </dl>
          </section>
          <section className="panel">
            <p className="muted small">Your login email and verification status are managed by the Replate team and cannot be changed here.</p>
          </section>
        </aside>
      </form>
    </>
  );
}