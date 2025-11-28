import 'dotenv/config';
import connectDB from '../src/config/db.js';
import userModel from '../src/models/User.js';

async function run() {
  await connectDB();
  console.log('Connected to DB for test');

  // Clean up any test users with special prefix
  await userModel.deleteMany({ userName: { $regex: '^test_user_' } });

  const username = 'test_user_duplicatetest';
  const first = {
    tgId: 1001,
    firstName: 'TestOne',
    userName: username,
  };

  const second = {
    tgId: 2002,
    firstName: 'TestTwo',
    userName: username, // same username as first user
  };

  // Insert first user
  await userModel.findOneAndUpdate({ tgId: first.tgId }, { $set: first }, { upsert: true, new: true });
  console.log('Inserted first user');

  // Attempt to insert second user using the same logic as /start
  const userUpdate = { ...second };
  try {
    await userModel.findOneAndUpdate({ tgId: Number(second.tgId) }, { $set: userUpdate }, { upsert: true, new: true });
    console.log('Second user created with duplicate username? Should not happen');
  } catch (err) {
    console.log('Got error as expected:', err.code, err.keyPattern);
    if (err.code === 11000 && err.keyPattern && err.keyPattern.userName) {
      console.log('Retrying without userName...');
      delete userUpdate.userName;
      await userModel.findOneAndUpdate({ tgId: Number(second.tgId) }, { $set: userUpdate }, { upsert: true, new: true });
      console.log('Second user created without userName');
    }
  }

  const users = await userModel.find({ userName: { $in: [username] } });
  console.log('Users with username:', users);
  const secondUser = await userModel.findOne({ tgId: second.tgId });
  console.log('Second user record:', secondUser);
  process.exit(0);
}

run().catch(err => {
  console.error('Test script error', err);
  process.exit(1);
});
