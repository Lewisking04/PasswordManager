// Password Manager - script.js
// This file contains all the logic behind the application

// Classes
// These represent the main objects used in the application, based on my UML diagrams

// Used to represent the user. This stores the master password and checks if the login is correct
class User {

    constructor(masterPassword) {

        this.masterPassword = masterPassword;
    }

    // Returns true if the input matches the master password, false if not
    authenticate(input) {

        return input === this.masterPassword;

    }

}


// Used to represent a single saved credential
class Credential {

    constructor(siteName, username, password) {

        this.siteName = siteName;
        this.username = username;
        this.password = password;

    }

    // Used to return the credential as a readable string to be used in search results
    display() {

        return `${this.siteName} — Username: ${this.username}, Password: ${this.password}`;

    }

}

// this class is used for the password strength checker, the algorithm is very simple at this stage determend by the use of letters, numbers and the amount of characters
class PasswordStrengthChecker {

    evaluateStrength(password) {

        if (!password) return "N/A";

        let score = 0;
        if (password.length >= 8) score++;  // long enough
        if (/[A-Z]/.test(password)) score++;  // has uppercase letters
        if (/[0-9]/.test(password)) score++; // has a number
        if (/[^A-Za-z0-9]/.test(password)) score++; // has a special character

        if (score <= 1) return "Weak";
        if (score === 2) return "Medium";
        return "Strong";

    }

}

// this class is used to simulate 'local' storage and to store the credentials of the user
class StorageManager {

    constructor() {

        this.credentials = [];

    }

    // Used to add a credential to the list
    addCredential(credential) {

        this.credentials.push(credential);

    }

    // Used to search for credentials by site name (not case - sensitive)
    searchBySiteName(siteName) {

        return this.credentials.filter(
            c => c.siteName.toLowerCase() === siteName.toLowerCase()
        );

    }

    // Used to remove a credential fro the list
    deleteCredential(index) {

        this.credentials.splice(index,1);

    }

    // Returns all stored credentials
    getAll() {

        return this.credentials;

    }
}

// key for encryption of the saved data
const encryptionKey = "KingEncryptionKey8501!"

// function to encrypt and then save credentials to local storage
function saveToLocalStorage()
{
    const encryptedCreds = storageManager.getAll().map(c => 
    ({

        siteName: encrypt(c.siteName),
        username: encrypt(c.username),
        password: encrypt(c.password)

    }));

    localStorage.setItem("credentials", JSON.stringify(encryptedCreds));

}

// function to load credentials from local storage, decrypts them and loads them to the application
function loadFromLocalStorage()
{

    const data = localStorage.getItem("credentials");
    if (data)
    {

        const parsed = JSON.parse(data);
        parsed.forEach(c =>
        {

            storageManager.addCredential(new Credential(
                decrypt(c.siteName),
                decrypt(c.username),
                decrypt(c.password)
            ));

        });

    }

}

// encrypts a piece of text using AES encryption
function encrypt(text)
{

    return CryptoJS.AES.encrypt(text, encryptionKey).toString();

}

// decrypts an encrypted string back into readable text
function decrypt(ciphertext)
{

    try
    {

        const bytes = CryptoJS.AES.decrypt(ciphertext, encryptionKey);
        return bytes.toString(CryptoJS.enc.Utf8);

    } catch
    {

        return ""; // returns an empty string if decryption fails

    }




}

// Setup
// Creates the main objects and references for all the HTML elements that are needed

// global variable to track editing state
let editIndex = null;
// below are objects required for the system such as the 'master password' for testing purposes of the prototype
const systemUser = new User("admin123");
const storageManager = new StorageManager();
const strengthChecker = new PasswordStrengthChecker();
const loginSection = document.getElementById("loginSection");
const appSection = document.getElementById("appSection");

// header buttons
const vaultBtn = document.getElementById("VaultButton");
const addBtnNav = document.getElementById("AddButton");
const settingsBtn = document.getElementById("SettingsButton");
const logoutBtn = document.getElementById("LogoutButton");

// containers for each of my three screens
const vaultView = document.getElementById("vaultViewer");
const addView = document.getElementById("addFunc");
const settingsView = document.getElementById("settingsViewer");

// controls for the vault page
const searchButton = document.getElementById("searchButton");
const clearButton = document.getElementById("clearButton");
const emptyMessage = document.getElementById("empty");

// controls for the settings page
const exportButton = document.getElementById("exportButton");
const importButton = document.getElementById("importButton");
const deleteButton = document.getElementById("deleteButton");
const importMessage = document.getElementById("importMessage");
const deleteMessage = document.getElementById("deleteMessage");


// creates a login system that currently is very simplistic and only has one set password that allows access
document.getElementById("loginBtn").addEventListener("click", () => {

    const input = document.getElementById("masterPassword").value;

    if (systemUser.authenticate(input)) {

        loginSection.classList.add("is-hidden");
        appSection.classList.remove("is-hidden");

        // the following is used to ensure that the vault is populated after login
        storageManager.credentials = [];
        loadFromLocalStorage();
        renderCredentials();

        

    } else {

        document.getElementById("loginMessage").textContent = "Incorrect password.";

    }

});

// header navigation buttons
vaultBtn.addEventListener("click", () => 
{
    showView("vault");
    renderCredentials();
    
});

// used to add a new credential to the system
addBtnNav.addEventListener("click", () =>
{

    showView("add");

});

// used to show the settings view
settingsBtn.addEventListener("click", () =>
{

    showView("settings");

});

// hides the application and returns to the login screen
logoutBtn.addEventListener("click", () =>
{

    appSection.classList.add("is-hidden");
    loginSection.classList.remove("is-hidden");

    storageManager.credentials = [];
    document.getElementById("masterPassword").value = "";
    document.getElementById("loginMessage").textContent = "";

});




// this is used to take the input of the password that is going to be set and applies the password strength algorithm to it for live feedback
document.getElementById("password").addEventListener("input", (e) => {

    const strength = strengthChecker.evaluateStrength(e.target.value);
    document.getElementById("strength").textContent = strength;

});


// the following code is used to add credentials to the storageManager and then display them accoridingly, the code ensures that the inputs are validated and takes all the fields required
document.getElementById("addBtn").addEventListener("click", () => {

    const site = document.getElementById("siteName").value.trim();
    const user = document.getElementById("username").value.trim();
    const pass = document.getElementById("password").value.trim();

    // all fields must be filled in
  if (!site || !user || !pass) {
  alert("Please fill in all fields.");
  return;
    }

    if(editIndex !== null)
    {
        // edit mode is used to update an existing credential
        storageManager.credentials[editIndex] = new Credential(site, user, pass);
        editIndex = null;
        document.getElementById("addBtn").textContent = "Add Credential";
        document.getElementById("cancelEditButton").classList.add("is-hidden");

    } else {

        // add mode is used to create a new credential
        const cred = new Credential(site, user, pass);
        storageManager.addCredential(cred);

    }

    saveToLocalStorage();
    renderCredentials();
    showView("vault");

    // clears fields at the end of the process
    document.getElementById("siteName").value = "";
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";

});


// the following code is used for the 'search by site name' logic that allows the user to search the storageManager to find the credentials tied to the site name stored
document.getElementById("searchButton").addEventListener("click", () => {

    const site = document.getElementById("searchSite").value.trim();
    const results = storageManager.searchBySiteName(site);

    const resultDiv = document.getElementById("searchResult");

    if (results.length === 0) {

        resultDiv.textContent = "No credentials found.";

    } else {

        resultDiv.innerHTML = results.map(r => r.display()).join("<br>");

    }

});

// used to clear the search button
clearButton.addEventListener("click", () =>
{

    document.getElementById("searchSite").value = "";
    document.getElementById("searchResult").textContent = "";
    renderCredentials();

});


// shows one of the three views (vault, add, settings) and hides the other two
function showView(viewName)
{

    vaultView.classList.add("is-hidden");
    addView.classList.add("is-hidden");
    settingsView.classList.add("is-hidden");

    if (viewName === "vault"){
        vaultView.classList.remove("is-hidden");
    }
    if (viewName === "add"){
        addView.classList.remove("is-hidden");
    }
    if (viewName === "settings"){
        settingsView.classList.remove("is-hidden");
    }
        

}


// displayed at the bottom as a list of all the credentials stored within the storageManager
function renderCredentials() {

    const list = document.getElementById("credentialList");
    list.innerHTML = ""; // clears the current list before redrawing
    const allCreds = storageManager.getAll();

    // shows the "no credential" message if the list is empty
    if (allCreds.length === 0) {
        emptyMessage.classList.remove("is-hidden");
    } else {
        emptyMessage.classList.add("is-hidden");
    }

    allCreds.forEach((cred, index) => {

        const div = document.createElement("div");

        // Create masked password
        const masked = "•".repeat(cred.password.length);

        // Create text span
        const textSpan = document.createElement("span");
        textSpan.textContent = `${cred.siteName} — Username: ${cred.username}, Password: ${masked}`;

        // Create show/hide button
        const toggleBtn = document.createElement("button");
        toggleBtn.textContent = "Show";
        toggleBtn.style.marginLeft = "10px";

        let isVisible = false;

        toggleBtn.addEventListener("click", () => {
            isVisible = !isVisible;
            textSpan.textContent = `${cred.siteName} — Username: ${cred.username}, Password: ${isVisible ? cred.password : masked}`;
            toggleBtn.textContent = isVisible ? "Hide" : "Show";
        });

        // Delete button
        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.style.marginLeft = "10px";

        deleteBtn.addEventListener("click", () => {
            storageManager.deleteCredential(index);
            saveToLocalStorage();
            renderCredentials();
        });

        // Edit button
        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.style.marginLeft = "10px";

        editBtn.addEventListener("click", () => {
            startEditCredential(index);
        });

        // Append everything
        div.appendChild(textSpan);
        div.appendChild(toggleBtn);
        div.appendChild(deleteBtn);
        div.appendChild(editBtn);

        list.appendChild(div);
    });
}
    
// loads an exisiting credential into a form so that the user can edit it
function startEditCredential(index)
{

    const cred = storageManager.getAll()[index];

    // fill in the form with the current values
    document.getElementById("siteName").value = cred.siteName;
    document.getElementById("username").value = cred.username;
    document.getElementById("password").value = cred.password;

    editIndex = index;
    showView("add");
    document.getElementById("addBtn").textContent = "Save Changes";
    document.getElementById("cancelEditButton").classList.remove("is-hidden");

}

// used to cancel the edit mode without saving and puts the view back on the vault
document.getElementById("cancelEditButton").addEventListener("click", () =>
{

    editIndex = null;
    document.getElementById("addBtn").textContent = "Add Credential";
    document.getElementById("cancelEditButton").classList.add("is-hidden");

    document.getElementById("siteName").value = "";
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";

    showView("vault");

})

// the export button downloads all the credentials as an encrypted JSON file
exportButton.addEventListener("click", () => {
    exportCredentials();
    exportMessage.textContent = "Export complete.";
});

// the import button open the file picker so that the user can choose a JSON file to import
importButton.addEventListener("click", () => {
    document.getElementById("importFile").click();
});

// runs when the user picks a file to import
document.getElementById("importFile").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
        importCredentials(file);
    }
});

// removes every credential from the memory and storage
deleteButton.addEventListener("click", () => {
    storageManager.credentials = [];
    saveToLocalStorage();
    renderCredentials();
    deleteMessage.textContent = "All credentials deleted.";
});

// creats a downloadable JSON file containing all credentials
function exportCredentials()
{

    const encryptedCreds = storageManager.getAll().map(c => ({
        siteName: encrypt(c.siteName),
        username: encrypt(c.username),
        password: encrypt(c.password)
    }));

    const data = JSON.stringify(encryptedCreds, null, 2);
    const blob = new Blob([data], { type: "application/json"});
    const url = URL.createObjectURL(blob);

    // creates a temporary link and clicks it to trigger the download
    const a = document.createElement("a");
    a.href = url;
    a.download = "credentials_export.json";
    a.click();

    URL.revokeObjectURL(url); // cleans up the temporary link


}

// reads a JSON file chosen by the user, decrypts it then loads the credentials into the system
function importCredentials(file)
{

    const reader = new FileReader();

    reader.onload = (event) =>
    {

        try
        {

            const imported = JSON.parse(event.target.result);

            // checks that the file is in the correct format
            if (!Array.isArray(imported))
            {

                importMessage.textContent = "Invalid File Format.";
                return;

            }

            // replaces existing credentials with the imported ones
            storageManager.credentials = [];
            imported.forEach(c =>
            {

                storageManager.addCredential(new Credential(
                    
                    decrypt(c.siteName),
                    decrypt(c.username),
                    decrypt(c.password)
                
                ));

            });

            saveToLocalStorage();
            renderCredentials();
            importMessage.textContent = "Import Successful.";
            showView("vault");


        }

        catch(e)
        {

            importMessage.textContent = "Error reading file.";


        }

    };

    reader.readAsText(file); // start reading the file

}

