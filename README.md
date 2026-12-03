# ClinicAppointmentSystem

# Clinic Appointment Scheduling System

A full-stack web application designed to simplify clinic appointment management. It provides separate dashboards for Frontdesk and Providers, appointment booking, slot management, patient visit notes, and appointment status tracking.

## 🌐 Live Demo

- **Frontend:** [Clinic Appointment Scheduling System](https://clinic-appointment-system-7n0efw85g-riya-srivastava-s-projects.vercel.app/)
- **Backend API:** [Render Backend](https://clinic-appointment-backend-dakw.onrender.com/)
## 🔑 Demo Login Credentials

The following demo accounts are available for evaluating the application.

| Role | Email | Password |
|---|---|---|
| Frontdesk | `frontdesk@test.com` | `Test@12345` |
| Provider | `provider@test.com` | `Test@12345` |

### How to Login
1. Open the [Clinic Appointment Scheduling System](https://clinic-appointment-system-7n0efw85g-riya-srivastava-s-projects.vercel.app/).
2. Enter the credentials for either Frontdesk or Provider.
3. Click Login to access the respective dashboard.

**Note:** These accounts are provided for demonstration and project evaluation purposes.
## 🚀 Features

### Authentication & Role-Based Access
- Secure user authentication using JWT.
- Separate access for Frontdesk and Provider roles.
- Password hashing using bcrypt.

### Frontdesk Dashboard
- View and manage appointments.
- Book appointments for patients.
- View appointment status.
- Manage appointment workflows.
- View alerts and export appointment data as CSV.

### Provider Dashboard
- View dashboard statistics and recent appointments.
- Manage appointment slots.
- Create single or bulk appointment slots.
- Edit, archive, and restore slots.
- View and manage appointments.
- Create and update patient visit notes.

### Appointment Management
- Book and manage appointments.
- Confirm appointments.
- Check in patients.
- Complete appointments.
- Mark appointments as no-show.
- Cancel appointments.
- Maintain appointment history.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT |
| Password Security | bcryptjs |
| API Requests | Axios |
| Icons | Lucide React |
| Deployment | Vercel, Render |

## 📁 Project Structure

```text
ClinicAppointmentSystem/
│
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       └── styles/
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/riasri16/clinic-appointment-system.git
cd clinic-appointment-system
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
CLIENT_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

The backend will run at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend will run at:

`http://localhost:5173`

## 🔗 API Base URL

For local development:

```text
http://localhost:5000/api
```

For production:

```text
https://clinic-appointment-backend-dakw.onrender.com/api
```

## 🔐 Security

- Passwords are hashed before storing them.
- JWT-based authentication protects authorized routes.
- Role-based middleware restricts access to specific operations.
- Environment variables are used for sensitive configuration.
- `.env` files and credentials should never be committed to GitHub.

## ☁️ Deployment

The application is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

## 🎯 Project Objective

The objective of this project is to develop a centralized appointment scheduling system that improves clinic workflow, reduces manual appointment management, and helps Frontdesk staff and Providers manage appointments efficiently.

## 👩‍💻 Author

**Riya Srivastava**

B.Tech – Information Technology  
Madan Mohan Malaviya University of Technology (MMMUT), Gorakhpur

GitHub: [@riasri16](https://github.com/riasri16)

---

⭐ If you find this project useful, feel free to explore the repository and the live application.
