import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import "./styles.css";

const api = axios.create({ baseURL: "/api" });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("studentCrudToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const emptyStudent = {
  studentId: "",
  name: "",
  email: "",
  course: "",
  age: "",
  city: "",
};

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("studentCrudUser")) || null;
    } catch {
      return null;
    }
  });
  const [login, setLogin] = useState({ email: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyStudent);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const isAdmin = user?.role === "admin";

  const loadStudents = async () => {
    try {
      const response = await api.get("/students");
      setStudents(response.data);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setMessage(error.response?.data?.message || "Unable to load students");
      }
    }
  };

  useEffect(() => {
    if (!user) return;
    api
      .get("/students")
      .then((response) => setStudents(response.data))
      .catch((error) => {
        if (error.response?.status === 401) {
          logout();
        } else {
          setMessage(error.response?.data?.message || "Unable to load students");
        }
      });
  }, [user]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError("");
    try {
      const response = await api.post("/auth/login", login);
      localStorage.setItem("studentCrudToken", response.data.token);
      localStorage.setItem("studentCrudUser", JSON.stringify(response.data.user));
      setUser(response.data.user);
      setLogin({ email: "", password: "" });
    } catch (error) {
      setLoginError(error.response?.data?.message || "Unable to log in. Check the backend configuration.");
    }
  };

  function logout() {
    localStorage.removeItem("studentCrudToken");
    localStorage.removeItem("studentCrudUser");
    setUser(null);
    setStudents([]);
    setForm(emptyStudent);
    setEditingId(null);
    setMessage("");
  }

  const updateForm = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const clearForm = () => {
    setForm(emptyStudent);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const payload = { ...form, age: Number(form.age) };
      if (editingId) {
        if (!isAdmin) return;
        await api.put(`/students/${editingId}`, payload);
        setMessage("Student Updated Successfully");
      } else {
        await api.post("/students", payload);
        setMessage("Student Added Successfully");
      }
      clearForm();
      await loadStudents();
    } catch (error) {
      setMessage(error.response?.data?.message || "Operation Failed");
    }
  };

  const startEdit = (student) => {
    if (!isAdmin) return;
    setForm({
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      course: student.course,
      age: student.age,
      city: student.city,
    });
    setEditingId(student._id);
    setMessage("");
  };

  const deleteStudent = async (id) => {
    if (!isAdmin || !window.confirm("Are you sure you want to delete?")) return;
    try {
      await api.delete(`/students/${id}`);
      setMessage("Student Deleted Successfully");
      await loadStudents();
    } catch (error) {
      setMessage(error.response?.data?.message || "Delete Failed");
    }
  };

  if (!user) {
    return (
      <div className="container login-container">
        <h1>Student Management System</h1>
        <h2>Login</h2>
        {loginError && <p className="message error-message">{loginError}</p>}
        <form className="login-form" onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email Address"
            value={login.email}
            onChange={(event) => setLogin({ ...login, email: event.target.value })}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={login.password}
            onChange={(event) => setLogin({ ...login, password: event.target.value })}
            required
          />
          <button type="submit">Login</button>
        </form>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="top-bar">
        <div>
          <span className="welcome">Welcome, {user.username}</span>
          <span className={`role-label ${isAdmin ? "admin-role" : "user-role"}`}>
            {isAdmin ? "ADMIN" : "USER"}
          </span>
        </div>
        <button type="button" className="logout" onClick={logout}>Logout</button>
      </div>

      <h1>Student Management System</h1>
      <h2>{editingId ? "Update Student" : "Add New Student"}</h2>
      {message && <p className="message">{message}</p>}

      <form onSubmit={handleSubmit}>
        <input name="studentId" placeholder="Student ID" value={form.studentId} onChange={updateForm} required />
        <input name="name" placeholder="Student Name" value={form.name} onChange={updateForm} required />
        <input name="email" type="email" placeholder="Email Address" value={form.email} onChange={updateForm} required />
        <input name="course" placeholder="Course" value={form.course} onChange={updateForm} required />
        <input name="age" type="number" min="1" placeholder="Age" value={form.age} onChange={updateForm} required />
        <input name="city" placeholder="City" value={form.city} onChange={updateForm} required />
        <button type="submit">{editingId ? "Update Student" : "Add Student"}</button>
        <button type="button" className="clear" onClick={clearForm}>Clear</button>
      </form>

      <h2>Student Details</h2>
      <table>
        <thead>
          <tr>
            <th>Student ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Course</th>
            <th>Age</th>
            <th>City</th>
            {isAdmin && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {students.length === 0 ? (
            <tr><td colSpan={isAdmin ? 7 : 6}>No Students Found</td></tr>
          ) : students.map((student) => (
            <tr key={student._id}>
              <td>{student.studentId}</td>
              <td>{student.name}</td>
              <td>{student.email}</td>
              <td>{student.course}</td>
              <td>{student.age}</td>
              <td>{student.city}</td>
              {isAdmin && (
                <td>
                  <button type="button" className="edit" onClick={() => startEdit(student)}>Edit</button>
                  <button type="button" className="delete" onClick={() => deleteStudent(student._id)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
