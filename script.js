const hargaSatuan = 80000;
const jumlahInput = document.getElementById("jumlah");
const totalHargaEl = document.getElementById("totalHarga");
const beliBtn = document.getElementById("beliBtn");
const checkoutSection = document.getElementById("checkout");
const thankyouSection = document.getElementById("thankyou");
const finalTotalEl = document.getElementById("finalTotal");
const hiddenTotal = document.getElementById("hiddenTotal");
const ekspedisiSelect = document.getElementById("ekspedisi");
const metodeSelect = document.getElementById("metode");
const mobileBankingBtn = document.getElementById("mobileBankingBtn");

const scriptURL = "https://script.google.com/macros/s/AKfycbzqup3Lg6-yLB9n_nmGHGz50YDzoH-7iKge9O8QuTjsv300TLvuqNqmBFAWiEJymbPR/exec"; // <=== Ganti setelah deploy
const adminNumber = "6281259527857"; // Nomor WA admin

// ======= Perhitungan Harga & Input =======
function createHiddenInputs() {
  const form = document.getElementById("orderForm");
  const hiddenFields = [
    { id: "hiddenJumlah", name: "jumlah" },
    { id: "hiddenUkuran", name: "ukuran" },
    { id: "hiddenEkspedisi", name: "ekspedisi" }
  ];
  hiddenFields.forEach(f => {
    let el = document.getElementById(f.id);
    if (!el) {
      el = document.createElement("input");
      el.type = "hidden";
      el.name = f.name;
      el.id = f.id;
      form.appendChild(el);
    }
  });
}

function updateTotal() {
  let jumlah = parseInt(jumlahInput.value) || 1;
  let total = jumlah * hargaSatuan;
  totalHargaEl.textContent = total.toLocaleString("id-ID");
  updateFinalTotal();
}

function updateFinalTotal() {
  let jumlah = parseInt(jumlahInput.value) || 1;
  let subtotal = jumlah * hargaSatuan;
  let ongkirStr = ekspedisiSelect.value.split("-")[1]?.trim() || "0";
  let ongkir = parseInt(ongkirStr) || 0;
  let total = subtotal + ongkir;
  finalTotalEl.textContent = total.toLocaleString("id-ID");
  hiddenTotal.value = total;

  createHiddenInputs();
  document.getElementById("hiddenJumlah").value = jumlah;
  document.getElementById("hiddenUkuran").value = document.getElementById("ukuran").value;
  document.getElementById("hiddenEkspedisi").value = ekspedisiSelect.value.split(" - ")[0];
}

jumlahInput.addEventListener("input", updateTotal);
ekspedisiSelect.addEventListener("change", updateFinalTotal);

beliBtn.addEventListener("click", () => {
  checkoutSection.classList.remove("hidden");
  window.scrollTo(0, checkoutSection.offsetTop);
  updateFinalTotal();
});

mobileBankingBtn.addEventListener("click", () => {
  const briMoDeepLink = "brimo://";
  const briWebMobileBanking = "https://ib.bri.co.id/ib-bri/";
  window.open(briMoDeepLink, "_blank");
  setTimeout(() => {
    alert("Jika aplikasi mobile banking tidak terbuka, silakan lanjutkan transfer manual.");
  }, 1000);
});

// ======= Kirim Data ke Apps Script =======
const form = document.getElementById("orderForm");
form.addEventListener("submit", async e => {
  e.preventDefault();

  updateFinalTotal();
  createHiddenInputs();

  const buktiFile = document.getElementById("buktiTransfer").files[0];
  if (!buktiFile) {
    alert("Silakan upload bukti transfer terlebih dahulu.");
    return;
  }

  const reader = new FileReader();
  reader.onload = async function (event) {
    const base64Data = event.target.result.split(",")[1];
    const data = {
      nama: form.nama.value,
      whatsapp: form.whatsapp.value,
      alamat: form.alamat.value,
      ukuran: document.getElementById("ukuran").value,
      jumlah: jumlahInput.value,
      metode: form.metode.value,
      ekspedisi: ekspedisiSelect.value,
      total: hiddenTotal.value,
      buktiNama: buktiFile.name,
      buktiBase64: base64Data
    };

    try {
      const response = await fetch(scriptURL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const result = await response.json();

      if (result.result === "success") {
        alert("Pesanan berhasil dikirim! Bukti tersimpan di Drive.");
        checkoutSection.classList.add("hidden");
        thankyouSection.classList.remove("hidden");
        window.scrollTo(0, 0);
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      alert("Gagal kirim pesanan: " + error.message);
    }

    // Kirim ke WhatsApp admin
    const pesan =
      `Halo Admin, saya mau pesan jersey:\n` +
      `Nama: ${data.nama}\nWA: ${data.whatsapp}\nAlamat: ${data.alamat}\n` +
      `Ukuran: ${data.ukuran}\nJumlah: ${data.jumlah}\nTotal: Rp ${parseInt(data.total).toLocaleString("id-ID")}\n` +
      `Metode: ${data.metode}\nEkspedisi: ${data.ekspedisi}\nBukti: ${data.buktiNama} (tersimpan di Drive)`;

    const waURL = `https://wa.me/${adminNumber}?text=${encodeURIComponent(pesan)}`;
    window.open(waURL, "_blank");
  };
  reader.readAsDataURL(buktiFile);
});

document.addEventListener("DOMContentLoaded", () => {
  createHiddenInputs();
  updateTotal();
});
