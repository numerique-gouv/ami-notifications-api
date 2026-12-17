<div class="skeleton">
  <div class="universes">
    {#each Array(5).keys() as i}
      <div class="universe-line">
        <div class="lines">
          <div class="line1"></div>
        </div>
        <div class="switch">
          <div class="switch-skeleton"></div>
        </div>
      </div>
    {/each}
  </div>
</div>
<style>
  .skeleton {
    .universes {
      padding-top: 6rem;
    }
    .universe-line {
      padding: 0.75rem 0 0 0;
      border-bottom: 1px solid #dddddd;
      display: flex;
    }
    .lines {
      flex: 1;
      padding-right: 1rem;
    }
    .switch {
      width: 3.5rem;
      display: flex;
      justify-content: end;
      align-items: top;
    }
    .switch-skeleton {
      background: #ececfe;
      height: 1.5rem;
      border-radius: 1rem;
      width: 3rem;
    }
    .line1 {
      background: #f5f5fe;
      width: 100%;
      height: 1rem;
      margin-bottom: 0.875rem;
    }
  }
</style>
