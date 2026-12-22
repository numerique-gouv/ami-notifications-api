from rest_framework import serializers

from ami.partner.models import Partner


class MobileAppSubscriptionSerializer(serializers.Serializer):
    app_version = serializers.CharField()
    device_id = serializers.CharField()
    fcm_token = serializers.CharField()
    model = serializers.CharField()
    platform = serializers.CharField()


class RegistrationSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    user_id = serializers.UUIDField()
    subscription = MobileAppSubscriptionSerializer()
    created_at = serializers.DateTimeField()


class RegistrationCreateSerializer(serializers.Serializer):
    subscription = MobileAppSubscriptionSerializer()


class ConsentResponseSerializer(serializers.Serializer):
    consent_datetime = serializers.DateTimeField(allow_null=True)


class ConsentPostSerializer(serializers.Serializer):
    consent = serializers.BooleanField()


class ConsentPostResponseSerializer(serializers.Serializer):
    message = serializers.ChoiceField(choices=["Consent given", "Consent withdrawn"])


class ConsentSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    partner_id = serializers.CharField(source="partner.slug")
    partner_name = serializers.CharField(source="partner.name")
    consent_datetime = serializers.DateTimeField()


class ConsentUpdateSerializer(serializers.Serializer):
    partner_id = serializers.CharField()
    consent = serializers.BooleanField()

    def validate_partner_id(self, value):
        if value:
            try:
                return Partner.objects.get(slug=value, displayed_on_front=True).id
            except Partner.DoesNotExist:
                raise serializers.ValidationError(
                    "'partner_id' inconnu.",
                    "invalid",
                )
        return None


class RegistrationPutActionSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=["removeFromDeviceId"])


class RegistrationRemoveFromDeviceIdSerializer(serializers.Serializer):
    device_id = serializers.CharField()


class ConsentsUpdateSerializer(serializers.Serializer):
    consent = serializers.BooleanField()


class PersonalDataConsentSerializer(serializers.Serializer):
    consent_datetime = serializers.DateTimeField()


class PersonalDataConsentPostResponseSerializer(serializers.Serializer):
    message = serializers.ChoiceField(
        choices=["Personal data consent given", "Personal data consent withdrawn"]
    )


class PersonalDataConsentUpdateSerializer(serializers.Serializer):
    consent = serializers.BooleanField()


class ApiParticulierCafAdresseSerializer(serializers.Serializer):
    code_postal_ville = serializers.CharField()
    complement_information = serializers.CharField(allow_null=True)
    complement_information_geographique = serializers.CharField(allow_null=True)
    destinataire = serializers.CharField(allow_null=True)
    lieu_dit = serializers.CharField(allow_null=True)
    numero_libelle_voie = serializers.CharField()
    pays = serializers.CharField()


class ApiParticulierCafPersonSerializer(serializers.Serializer):
    date_naissance = serializers.CharField()
    nom_naissance = serializers.CharField()
    nom_usage = serializers.CharField(allow_null=True)
    prenoms = serializers.CharField()
    sexe = serializers.CharField()


class ApiParticulierCafQuotientFamilialSerializer(serializers.Serializer):
    annee = serializers.IntegerField()
    annee_calcul = serializers.IntegerField()
    fournisseur = serializers.CharField()
    mois = serializers.IntegerField()
    mois_calcul = serializers.IntegerField()
    valeur = serializers.IntegerField()


class ApiParticulierCafSerializer(serializers.Serializer):
    adresse = ApiParticulierCafAdresseSerializer(many=False)
    allocataires = serializers.ListField(child=ApiParticulierCafPersonSerializer())
    enfants = serializers.ListField(child=ApiParticulierCafPersonSerializer())
    quotient_familial = ApiParticulierCafQuotientFamilialSerializer()


class ApiParticulierVehiculeCodeLabelSerializer(serializers.Serializer):
    code = serializers.CharField(allow_null=True)
    label = serializers.CharField(allow_null=True)


class ApiParticulierVehiculeCaracteristiquesTechniquesSerializer(serializers.Serializer):
    marque = serializers.CharField(allow_null=True)
    type_variante_version = serializers.CharField(allow_null=True)
    denomination_commerciale = serializers.CharField(allow_null=True)
    masse_charge_maximale = serializers.IntegerField(allow_null=True)
    categorie_vehicule = ApiParticulierVehiculeCodeLabelSerializer()
    genre_national = ApiParticulierVehiculeCodeLabelSerializer()
    cylindree = serializers.IntegerField()
    type_carburant = ApiParticulierVehiculeCodeLabelSerializer()
    taux_co2 = serializers.IntegerField()
    classe_environnementale = ApiParticulierVehiculeCodeLabelSerializer()


class ApiParticulierVehiculeDonneesImmatriculationSerializer(serializers.Serializer):
    numero_immatriculation = serializers.CharField()
    date_premiere_immatriculation = serializers.CharField()
    statut_location = ApiParticulierVehiculeCodeLabelSerializer()


class ApiParticulierVehiculeAdresseSerializer(serializers.Serializer):
    complement_information = serializers.CharField(allow_null=True)
    num_voie = serializers.CharField()
    type_voie = serializers.CharField()
    libelle_voie = serializers.CharField()
    code_postal_ville = serializers.CharField()
    libelle_commune = serializers.CharField()
    lieu_dit = serializers.CharField(allow_null=True)
    etage_escalier_appartement = serializers.CharField(allow_null=True)
    extension = serializers.CharField(allow_null=True)
    pays = serializers.CharField()


class ApiParticulierVehiculeIdentiteSerializer(serializers.Serializer):
    nom = serializers.CharField()
    prenom = serializers.CharField()
    sexe_etat_civil = serializers.CharField()
    annee_date_naissance = serializers.IntegerField()
    mois_date_naissance = serializers.IntegerField()
    jour_date_naissance = serializers.IntegerField()
    code_departement_naissance = serializers.CharField()


class ApiParticulierVehiculeSerializer(serializers.Serializer):
    identite_particulier = ApiParticulierVehiculeIdentiteSerializer()
    adresse_particulier = ApiParticulierVehiculeAdresseSerializer()
    statut_rattachement = serializers.CharField()
    donnees_immatriculation_vehicule = ApiParticulierVehiculeDonneesImmatriculationSerializer()
    caracteristiques_techniques_vehicule = (
        ApiParticulierVehiculeCaracteristiquesTechniquesSerializer()
    )


# many=False ?
