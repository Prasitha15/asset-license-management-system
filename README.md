Internal Asset and License Management System

1. Project Overview

The Internal Asset and License Management System is a web application developed to help an organization manage its hardware assets and software licenses in one place
The system helps the IT team track assets, assign them to employees, manage software license seats, and receive alerts before warranties or licenses expire
It also helps prevent duplicate asset assignments and supports the recovery of company assets when an employee leaves

2. Features

 Secure login for Admin and Employee roles
 Add, view, edit, search, and filter hardware assets
 Assign and return hardware assets
 View asset assignment history
 Add and manage software licenses
 Allocate and release license seats
 Dashboard showing asset status and license usage
 Alerts for upcoming warranty and license expiry
 Audit trail for important actions
 Employee deactivation and pending asset recovery
 Employee access limited to their own assigned assets and licenses
 Report hardware or software issues

3. Technology Stack

 Frontend: React
 Backend: Node.js and Express.js
 Database: MySQL
 Authentication: JWT and bcrypt
 API communication: REST API
 Database connection: mysql2

4. Project Structure

 frontend/ – React user interface
 backend/ – Express server, API routes, controllers, and authentication
 database/ – MySQL database schema
 README.md – Project documentation
 DECISION_NOTE.md – Explanation of selected challenges
 AI_USAGE_NOTE.md – AI tools used during development


5. Demo Credentials

Use the seeded accounts created by the project seed script

Admin:
 Email: admin@example.com
 Password: Password@123

Employee:
 Email: prasitha@email.com
 Password: Password@123

Replace these placeholders with the actual demo credentials before submission

6. Main API Endpoints

POST - /api/auth/login - Login
GET -  /api/auth/me - Get current user
GET -  /api/assetsView - assets
POST - /api/assets - Add an asset
POST - /api/assets/:id/assign - Assign an asset
POST - /api/assets/:id/return - Return an asset
GET - /api/licenses - View licenses
POST - /api/licenses - Add a license
POST - /api/licenses/:id/assign -  Allocate a license seat
GET - /api/alertsView - expiry alerts
GET - /api/audit View - audit logs

7. Level 2 Challenges

Audit Trail

The system records important actions such as asset assignment, return, editing, and status changes. Admin users can view the audit logs and asset history

Employee Exit

When an employee is deactivated, their active software license assignments are released automatically. Hardware assigned to them is added to the pending recovery list until it is physically returned

8. Known Limitations

The project is a proof of concept and is designed for demonstration
Automated test coverage is limited
The application is not currently deployed to a public hosting platform
Email notifications are not implemented
Some advanced asset reporting features may be added in the future

9. Future Improvements

Deploy the application to a cloud platform
Add automated tests
Add email notifications for expiry alerts
Add CSV or Excel import and export
Add QR codes for assets
Improve reporting and asset depreciation tracking
