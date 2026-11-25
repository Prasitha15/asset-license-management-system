Decision Note – Internal Asset and License Management System

Selected Challenges:

I selected Challenge A: Audit Trail and Challenge B: Employee Exit

Challenge A – Audit Trail:

    I selected the Audit Trail challenge because an organization needs to know who changed an asset and when the change happened
    The system records important actions such as asset assignment, return, editing, and status changes. Admin users can view the audit logs and asset history
    This helps the IT team track changes, identify mistakes, and maintain accountability

Challenge B – Employee Exit:

    I selected the Employee Exit challenge because company assets must be recovered when an employee leaves the organization
    When an employee is deactivated, the system automatically releases their active software license assignments. Their assigned hardware is added to a pending recovery list
    The hardware remains assigned until the IT team confirms that it has been returned. This helps prevent company equipment from being lost

Technical Decisions and Trade-offs:

    I used React for the frontend, Node.js and Express.js for the backend, and MySQL for the database
    I selected MySQL because the project contains related data such as users, assets, assignments, and licenses
    I used JWT authentication and bcrypt password hashing to protect user accounts. Backend role checks ensure that employees cannot access administrative operations
    Database transactions and row locking are used for important assignment operations to prevent two users from assigning the same asset at the same time
    I focused on the main business rules and working features instead of spending too much time on advanced design or optional features

What I Deliberately Cut:

    I did not implement public deployment, automated test coverage, email notifications, QR codes, or Excel import and export because of the limited development time

Future Improvements: 

    With more time, I would add automated tests, deploy the application, improve reporting, and implement email notifications for upcoming expirations

