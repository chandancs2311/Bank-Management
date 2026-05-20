// seedAuth.cjs
const admin = require("firebase-admin");
const fs = require("fs");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const auth = admin.auth();

async function createAuthUser(uid, email, password, role) {
  try {
    // Delete existing user if present to reset
    try {
      await auth.deleteUser(uid);
      console.log(`Deleted existing Auth user: ${uid}`);
    } catch (e) {
      // User doesn't exist, ignore
    }

    const user = await auth.createUser({
      uid: uid,
      email: email,
      password: password,
      displayName: role
    });
    console.log(`Successfully created Auth user: ${email} (${role}) with UID: ${user.uid}`);
  } catch (error) {
    console.error(`Error creating Auth user ${email}:`, error.message);
  }
}

async function runSeeding() {
  console.log("Starting Auth Seeding...");

  // Seed Admin
  const admins = JSON.parse(fs.readFileSync("./Seed/admins.json", "utf8"));
  for (const a of admins) {
    await createAuthUser(a.uid, a.email, a.password, "admin");
  }

  // Seed Employees
  const employees = JSON.parse(fs.readFileSync("./Seed/employees.json", "utf8"));
  for (const emp of employees) {
    await createAuthUser(emp.employeeId, emp.email, emp.password, "employee");
  }

  // Seed standard customers
  const users = JSON.parse(fs.readFileSync("./Seed/users.json", "utf8"));
  for (const u of users) {
    // Set a default password if not provided
    const password = u.password || "User@12345";
    await createAuthUser(u.uid, u.email, password, "customer");
  }

  console.log("Auth Seeding completed successfully.");
}

runSeeding();
