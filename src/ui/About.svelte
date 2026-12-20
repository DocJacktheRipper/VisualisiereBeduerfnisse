<script lang="ts">
  let { ai }: { ai: boolean } = $props();
  let dialog: HTMLDialogElement;
  export const open = () => dialog.showModal();
</script>

<dialog bind:this={dialog} aria-labelledby="about-title">
  <h2 id="about-title">Über VisBed</h2>
  <p>
    VisBed ist ein Werkzeug zur Selbstreflexion, inspiriert von psychologischen Bedürfnismodellen. Es stellt keine
    Diagnosen und ersetzt keine Beratung oder Therapie. Die Vorschläge können falsch sein, besonders wenn sie von einer KI stammen. Was zutrifft, entscheidest du.
  </p>
  <h3>Der Name</h3>
  <p>VisBed ist ein Arbeitstitel und steht für <strong>Vis</strong>ualisierung von <strong>Bed</strong>ürfnissen.</p>
  <h3>Deine Daten</h3>
  {#if ai}
    <p>
      Deine Eingaben gehen direkt von diesem Browser an Mistral AI, um Vorschläge und Antworten zu erzeugen. VisBed selbst
      speichert nur, wenn du in der Auswertung „Speichern“ drückst, und dann verschlüsselt mit deinem Passwort, nur auf diesem Gerät. Gespeichertes kannst
      du auf der Startseite jederzeit löschen.
    </p>
  {:else}
    <p>
      Die Demo arbeitet mit vorbereiteten Vermutungen, ohne KI. Deine Eingaben bleiben in diesem Browser. Gespeichert wird
      nur, wenn du in der Auswertung „Speichern“ drückst; löschen kannst du es auf der Startseite.
    </p>
  {/if}
  <h3>Wenn es dir gerade sehr schlecht geht</h3>
  <p>
    Sprich bitte mit einem Menschen. Die Telefonseelsorge ist in Deutschland kostenlos und rund um die Uhr erreichbar:
    <a href="tel:08001110111">0800 111 0 111</a>. In akuter Gefahr wähle <a href="tel:112">112</a>.
  </p>
  <h3>Quelle</h3>
  <p class="small">
    Bedürfnisse sinngemäß übersetzt und gekürzt nach Desmet &amp; Fokkinga (2020),
    <a href="https://doi.org/10.3390/mti4030038" target="_blank" rel="noreferrer">Beyond Maslow’s Pyramid</a>,
    <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.
  </p>
  <form method="dialog"><button class="btn primary">Schließen</button></form>
</dialog>

<style>
  dialog { max-width: 34rem; width: calc(100% - 2rem); border: 0; border-radius: 18px; padding: 1.5rem; background: var(--card); color: var(--ink); box-shadow: var(--shadow); }
  dialog::backdrop { background: rgb(0 0 0 / 0.45); }
  h3 { font-size: 1rem; margin-top: 1rem; }
  h2 { margin-bottom: 0.5rem; }
  a { color: inherit; }
  form { margin-top: 1.25rem; text-align: right; }
</style>
