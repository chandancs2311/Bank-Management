const admin = require("firebase-admin");

const fs = require("fs");

const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function importCollection(collectionName, filePath) {

  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

  for (const item of data) {

    const id = item.id;

    delete item.id;

    await db.collection(collectionName).doc(id).set(item);

    console.log(`Inserted into ${collectionName}: ${id}`);
  }
}

async function runImport() {

  await importCollection("admins", "./Seed/admins.json");

  await importCollection("users", "./Seed/users.json");

  await importCollection("accounts", "./Seed/accounts.json");

  await importCollection("banks", "./Seed/banks.json");

  await importCollection("loans", "./Seed/loans.json");

  await importCollection("transactions", "./Seed/transactions.json");

  await importCollection("transfers", "./Seed/transfers.json");

  await importCollection("employees", "./Seed/employees.json");

  await importCollection("notifications", "./Seed/notifications.json");

  await importCollection("documents", "./Seed/documents.json");
  
  console.log("All data imported successfully.");
}

runImport();