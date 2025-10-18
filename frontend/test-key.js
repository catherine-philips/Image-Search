const { GoogleGenerativeAI } = require("@google/generative-ai");

// Your API keys
const apiKeys = [
  "AIzaSyAi-snzS9nPPHg3ZC5wBqFvfP_uiwZRHOc",
  "AIzaSyC5bxHPq4JiBaNcZsuL-a7ohiCbjFuPQeM",
  "AIzaSyDqJyrqN7kp9Ex3uNLQJt7U5eNGmfltVJw",
  "AIzaSyDCguT0Ykc7joevJ_kUkHLIgsqyoJfZW7U"
];


const workingKeys = [];
const failedKeys = [];

async function testKey(key, index) {
  try {
    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    
    console.log(`\n🔑 Testing Key #${index + 1}: ...${key.slice(-8)}`);
    
    const result = await model.generateContent("Say hello");
    const response = result.response.text();
    
    console.log(`✅ SUCCESS - Key #${index + 1} works!`);
    workingKeys.push({ index: index + 1, key, response: response.substring(0, 50) });
    
    return true;
  } catch (error) {
    console.log(`❌ FAILED - Key #${index + 1}: ${error.message.substring(0, 80)}...`);
    failedKeys.push({ 
      index: index + 1, 
      key, 
      error: error.message.includes('429') ? 'Quota Exceeded' : 
             error.message.includes('403') ? 'Invalid/Disabled' : 
             'Other Error'
    });
    
    return false;
  }
}

async function testAllKeys() {
  console.log(`\n🚀 Starting test of ${apiKeys.length} API keys...\n`);
  console.log("=" .repeat(60));
  
  // Test keys one by one with a delay to avoid rate limiting
  for (let i = 0; i < apiKeys.length; i++) {
    await testKey(apiKeys[i], i);
    
    // Small delay between tests to be nice to the API
    if (i < apiKeys.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  // Print summary
  console.log("\n" + "=".repeat(60));
  console.log("\n📊 SUMMARY");
  console.log("=".repeat(60));
  console.log(`✅ Working keys: ${workingKeys.length}`);
  console.log(`❌ Failed keys: ${failedKeys.length}`);
  console.log(`📈 Success rate: ${((workingKeys.length / apiKeys.length) * 100).toFixed(1)}%`);
  
  if (workingKeys.length > 0) {
    console.log("\n✅ WORKING KEYS:");
    console.log("-".repeat(60));
    workingKeys.forEach(k => {
      console.log(`Key #${k.index}: ${k.key}`);
    });
  }
  
  if (failedKeys.length > 0) {
    console.log("\n❌ FAILED KEYS:");
    console.log("-".repeat(60));
    failedKeys.forEach(k => {
      console.log(`Key #${k.index}: ${k.key} (${k.error})`);
    });
  }
  
  // Export working keys as comma-separated string
  if (workingKeys.length > 0) {
    console.log("\n📋 WORKING KEYS (comma-separated for .env):");
    console.log("-".repeat(60));
    console.log(workingKeys.map(k => k.key).join(','));
  }
}

// Run the test
testAllKeys().catch(console.error);