import { Address } from '$lib/address';

export type Origin = 'user_address' | 'manual';

type MairieJSON = {
  _address: Address;
  _origin: Origin;
};

export class Mairie {
  constructor(
    private _address: Address,
    private _origin: Origin
  ) {}

  static fromJSON(json: Mairie | MairieJSON): Mairie {
    if (json instanceof Mairie) {
      return json;
    }
    return new Mairie(Address.fromJSON(json._address), json._origin);
  }

  get address(): Address {
    return this._address;
  }

  get origin(): Origin {
    return this._origin;
  }
}
