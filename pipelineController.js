const PDFDocument = require("pdfkit");
const web3 = require("../config/web3");
const contractABI = require("../abi/DevOpsAudit.json");

// IMPORTANT: After deploying smart contract, paste the contract address here.
const contractAddress = "0x0A933EC2D664cCacf2df57dB3343FA34Fb362e42";

const contract = new web3.eth.Contract(contractABI.abi, contractAddress);

// Debug logs
console.log("ABI Loaded:", contractABI.abi.length);
console.log("Contract Address:", contractAddress);

// ------------------ ADD LOG ------------------
exports.addPipelineLog = async (req, res) => {
  try {
    const { commitID, developer, buildStatus, testStatus, deployStatus, artifactHash } = req.body;

    const accounts = await web3.eth.getAccounts();

    await contract.methods.addLog(
      commitID,
      developer,
      buildStatus,
      testStatus,
      deployStatus,
      artifactHash
    ).send({ from: accounts[0], gas: 3000000 });

    res.json({ message: "Log added successfully into blockchain" });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ------------------ GET ALL LOGS ------------------
exports.getPipelineLogs = async (req, res) => {
  try {
    const count = await contract.methods.getLogsCount().call();

    let logs = [];
    for (let i = 0; i < count; i++) {
      const log = await contract.methods.getLog(i).call();
      logs.push({
        commitID: log[0],
        developer: log[1],
        buildStatus: log[2],
        testStatus: log[3],
        deployStatus: log[4],
        artifactHash: log[5],
        timestamp: log[6]
      });
    }

    res.json(logs);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ------------------ SEARCH BY COMMIT ID ------------------
exports.searchByCommitID = async (req, res) => {
  try {
    const commitID = req.params.commitID;

    const count = await contract.methods.getLogsCount().call();

    let result = [];

    for (let i = 0; i < count; i++) {
      const log = await contract.methods.getLog(i).call();

      if (log[0] === commitID) {
        result.push({
          commitID: log[0],
          developer: log[1],
          buildStatus: log[2],
          testStatus: log[3],
          deployStatus: log[4],
          artifactHash: log[5],
          timestamp: log[6]
        });
      }
    }

    res.json(result);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ------------------ VERIFY HASH ------------------
exports.verifyHash = async (req, res) => {
  try {
    const { commitID, artifactHash } = req.body;

    const count = await contract.methods.getLogsCount().call();

    for (let i = 0; i < count; i++) {
      const log = await contract.methods.getLog(i).call();

      if (log[0] === commitID) {
        if (log[5] === artifactHash) {
          return res.json({
            status: "MATCH",
            message: "Artifact hash is verified!"
          });
        } else {
          return res.json({
            status: "NOT_MATCH",
            message: "Artifact hash mismatch!"
          });
        }
      }
    }

    res.json({
      status: "NOT_FOUND",
      message: "Commit ID not found in blockchain!"
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ------------------ PDF REPORT ------------------
exports.generatePDFReport = async (req, res) => {
  try {
    const count = await contract.methods.getLogsCount().call();

    let logs = [];
    for (let i = 0; i < count; i++) {
      const log = await contract.methods.getLog(i).call();
      logs.push({
        commitID: log[0],
        developer: log[1],
        buildStatus: log[2],
        testStatus: log[3],
        deployStatus: log[4],
        artifactHash: log[5],
        timestamp: log[6]
      });
    }

    const doc = new PDFDocument({ margin: 40, size: "A4" });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=DevOps_Report.pdf");

    doc.pipe(res);

    doc.fontSize(18).text("Blockchain DevOps Pipeline Report", { align: "center" });
    doc.moveDown();

    doc.fontSize(12).text(`Generated Date: ${new Date().toLocaleString()}`);
    doc.moveDown();
    doc.text("---------------------------------------------------------");
    doc.moveDown();

    logs.forEach((log, index) => {
      doc.fontSize(14).text(`Log ${index + 1}`, { underline: true });
      doc.moveDown(0.5);

      doc.fontSize(12).text(`Commit ID     : ${log.commitID}`);
      doc.text(`Developer     : ${log.developer}`);
      doc.text(`Build Status  : ${log.buildStatus}`);
      doc.text(`Test Status   : ${log.testStatus}`);
      doc.text(`Deploy Status : ${log.deployStatus}`);
      doc.text(`Artifact Hash : ${log.artifactHash}`);
      doc.text(`Timestamp     : ${new Date(log.timestamp * 1000).toLocaleString()}`);

      doc.moveDown();
      doc.text("---------------------------------------------------------");
      doc.moveDown();
    });

    doc.end();

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
